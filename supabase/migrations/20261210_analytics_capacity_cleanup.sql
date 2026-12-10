-- ============================================================================
-- 로드 투 MVP - 통계 원본 정리를 "날짜 기준(14일)"에서 "용량 기준"으로 바꿉니다
-- - 먼저 20261126_analytics_capacity.sql과 20261126_analytics_capacity_cron.sql이 실행되어 있어야 합니다.
-- - 매일 04:00 KST(19:00 UTC)에 요약은 지금처럼 만들고,
--   추정 사용량이 350MB를 넘은 날에만 가장 오래된 원본을 3일치씩 지웁니다.
--   최근 14일치 원본은 어떤 경우에도 남기고, 난이도 설문은 지우지 않습니다.
-- - 왜 추정 사용량인가: Postgres는 행을 지워도 DB 크기가 줄지 않고 빈 자리를 다시 씁니다.
--   DB 크기만 보면 한 번 넘은 뒤 매일 계속 지우게 되므로, 원본 테이블은 살아 있는 행의 크기로 다시 계산합니다.
--   (원본 테이블은 인덱스·페이지 여유까지 실제 데이터의 약 1.9배를 써서 2배로 셉니다)
-- - 다시 실행해도 같은 이름의 예약 하나만 남습니다.
-- - 기준을 바꾸려면 아래 cron.schedule의 (350, 14, 3)을 바꿔 다시 실행합니다.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.analytics_capacity_maintenance(
  p_threshold_mb integer DEFAULT 350,
  p_min_retain_days integer DEFAULT 14,
  p_days_per_run integer DEFAULT 3
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_db_bytes bigint := pg_database_size(current_database());
  v_events_bytes bigint := pg_total_relation_size('public.analytics_events');
  v_live_bytes bigint;
  v_used_bytes bigint;
  v_kept_days integer;
  v_retain integer := 3650; -- 기준 아래면 사실상 지우지 않음
  v_result jsonb;
BEGIN
  IF p_threshold_mb IS NULL OR p_threshold_mb < 100 THEN
    RAISE EXCEPTION 'p_threshold_mb must be at least 100 (got %)', p_threshold_mb;
  END IF;
  IF p_min_retain_days IS NULL OR p_min_retain_days < 7 THEN
    RAISE EXCEPTION 'p_min_retain_days must be at least 7 (got %)', p_min_retain_days;
  END IF;
  IF p_days_per_run IS NULL OR p_days_per_run < 1 THEN
    RAISE EXCEPTION 'p_days_per_run must be at least 1 (got %)', p_days_per_run;
  END IF;

  SELECT COALESCE(sum(pg_column_size(e.*)), 0) * 2 INTO v_live_bytes FROM public.analytics_events e;
  v_used_bytes := v_db_bytes - v_events_bytes + v_live_bytes;

  -- 원본(설문 제외)이 오늘(KST)을 포함해 며칠치 남아 있는지
  SELECT (now() AT TIME ZONE 'Asia/Seoul')::date - (min(created_at) AT TIME ZONE 'Asia/Seoul')::date
  INTO v_kept_days
  FROM public.analytics_events WHERE event_name <> 'survey_response';

  IF v_used_bytes > p_threshold_mb::bigint * 1024 * 1024 AND v_kept_days IS NOT NULL THEN
    v_retain := GREATEST(p_min_retain_days, v_kept_days - p_days_per_run);
  END IF;

  -- 요약 → 삭제 → 정리 기록은 기존 함수가 그대로 합니다.
  v_result := public.analytics_daily_maintenance(v_retain) || jsonb_build_object(
    'mode', 'capacity',
    'thresholdBytes', p_threshold_mb::bigint * 1024 * 1024,
    'estimatedUsedBytes', v_used_bytes,
    'dbBytes', v_db_bytes
  );
  UPDATE public.analytics_maintenance_log SET result = v_result
  WHERE id = (SELECT max(id) FROM public.analytics_maintenance_log);
  RETURN v_result;
END;
$$;

COMMENT ON FUNCTION public.analytics_capacity_maintenance(integer, integer, integer)
  IS '추정 사용량이 기준(MB)을 넘은 날에만 가장 오래된 원본을 며칠치씩 삭제 (최근 N일·설문은 유지, service_role 전용)';

REVOKE ALL ON FUNCTION public.analytics_capacity_maintenance(integer, integer, integer) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.analytics_capacity_maintenance(integer, integer, integer) FROM anon, authenticated;
GRANT EXECUTE ON FUNCTION public.analytics_capacity_maintenance(integer, integer, integer) TO service_role;

-- 같은 이름이라 기존 14일 예약을 덮어씁니다.
SELECT cron.schedule(
  'analytics-daily-maintenance',
  '0 19 * * *',
  $$SELECT public.analytics_capacity_maintenance(350, 14, 3)$$
);
