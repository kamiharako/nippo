// ログイン後の初期遷移先を決める純粋関数。
// docs/screen-definition.md SC00: 上長(部下が1名以上いる=is_manager)はSC04(承認待ち一覧/approvals)、
// それ以外の営業担当者はSC01(日報一覧/reports)へ遷移する。
// 営業と上長を兼ねるユーザーは暫定で上長優先(SC04)。詳細は docs/issues.md #10 を参照。
export const MANAGER_LANDING_PATH = "/approvals";
export const SALES_REP_LANDING_PATH = "/reports";

export function landingPathForRole(isManager: boolean): string {
  return isManager ? MANAGER_LANDING_PATH : SALES_REP_LANDING_PATH;
}
