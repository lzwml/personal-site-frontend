export type MatchEquip = {
  equipId: number;
  equipIcon: string;
  equipName: string;
};

export type NormalizedMatch = {
  externalId: string;
  playedAt: Date;
  mode: "ranked" | "peak" | "fun" | "other";
  modeName: string;
  heroId?: string;
  heroName: string;
  heroIcon?: string;
  result: "win" | "lose";
  kills: number;
  deaths: number;
  assists: number;
  score?: number;
  evaluate?: string;
  durationSec?: number;
  rankName?: string;
  stars?: number;
  /** 对局段位代码（营地 roleJob，跟随对局；rankName 可能是拉取时的当前段位） */
  rankCode?: number;
  /** 巅峰赛积分（对局结束后） */
  peakScore?: number;
  /** 本场巅峰分变化（new - old） */
  peakDelta?: number;
  mvp?: boolean;
  gold?: boolean;
  /** 奖牌文案，如 银牌打野 */
  medal?: string;
  /** 官方奖牌图 URL（evaluateUrlV3） */
  medalIcon?: string;
  /** mvp | svp */
  mvpType?: "mvp" | "svp";
  /** 官方 MVP/SVP 图标 URL（mvpUrlV3 / mvpUrlV2） */
  mvpIcon?: string;
  /** 阵营：blue | red */
  side?: "blue" | "red";
  economy?: number;
  /** 经济占本队比例（0–100） */
  economyPct?: number;
  /** 对英雄输出（营地 totalHeroHurtCnt） */
  damage?: number;
  /** 输出占本队比例（0–100） */
  damagePct?: number;
  /** 承伤英雄伤害（营地 totalBeheroHurtCnt） */
  takenDamage?: number;
  /** 承伤占本队比例（0–100） */
  takenDamagePct?: number;
  /** 参团率（0–100） */
  joinPct?: number;
  /** 对局时英雄战力（营地 fightPower） */
  combatPower?: number;
  /** 本场出装（来自对局详情） */
  equips?: MatchEquip[];
  rawJson?: string;
};

export type NormalizedProfile = {
  campId: string;
  gameNickname: string;
  gameAvatarUrl?: string;
  currentRank: string;
  currentStars: number;
  seasonWins?: number;
  seasonGames?: number;
  /** 本赛季排位平均评分（营地 averageScore，约 0–110） */
  rankScore?: number;
  /** 本赛季巅峰平均评分（营地 masterInfo.averageScore） */
  peakRating?: number;
  /** 当前巅峰分（营地 masterScore） */
  peakScore?: number;
  mvpCount?: number;
  goldCount?: number;
  area?: "wechat" | "qq";
};

export type FetchResult = {
  profile: NormalizedProfile;
  matches: NormalizedMatch[];
  /** 营地 roleId，用于补全对局详情 */
  roleId?: string;
};

export type PlayerSearchHit = {
  gameNickname: string;
  campId: string;
  area: "wechat" | "qq";
  currentRank?: string;
  currentStars?: number;
  /** 营地昵称（搜索匹配用，可能与游戏角色名不同） */
  campNickname?: string;
};

export class WzryApiError extends Error {
  code: "hidden" | "invalid_id" | "not_found" | "rate_limit" | "upstream" | "config";
  constructor(message: string, code: WzryApiError["code"]) {
    super(message);
    this.code = code;
  }
}

export interface WzryApiClient {
  /** 按王者名称查询（可返回多名同名提示，mock 精确命中一人） */
  searchByNickname(nickname: string): Promise<PlayerSearchHit[]>;
  fetchBattles(
    campId: string,
    options?: {
      num?: number;
      nickname?: string;
      /** 已入库对局 externalId；传入则增量拉取（撞到已知对局即停） */
      knownExternalIds?: string[];
      /** 是否拉取对局详情（出装/经济/伤害）；默认 true */
      enrichDetails?: boolean;
    },
  ): Promise<FetchResult>;
  /**
   * 检查目标玩家是否开放战绩查询。
   * 未开放时应抛出 code=hidden；未实现则跳过预检。
   */
  assertBattleQueryAllowed?(campId: string): Promise<void>;
}

export function detectMode(mapName: string): NormalizedMatch["mode"] {
  if (!mapName) return "other";
  if (mapName.includes("排位") || mapName.includes("排位赛")) return "ranked";
  if (mapName.includes("巅峰")) return "peak";
  if (mapName.includes("匹配") || mapName.includes("娱乐") || mapName.includes("5v5")) return "fun";
  return "other";
}
