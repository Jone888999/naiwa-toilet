import { api } from "../../shared/api/client";
import type { Toilet } from "../../shared/api/types";
import { MAP_FILTERS } from "../../shared/data/catalog";
import { assetUrl, cn, walkingMinutes } from "../../shared/lib/format";
import { applyAction, useTask } from "../../shared/lib/hooks";
import { useModalStore } from "../../shared/stores/modal";
import { useSessionStore } from "../../shared/stores/session";
import { toast } from "../../shared/stores/toast";
import { useCurrentLocation, useUIStore } from "../../shared/stores/ui";
import { Icon } from "../../shared/ui/primitives";
import { useNavigateToilet } from "./useNavigateToilet";

function toiletMatches(toilet: Toilet, query: string, filter: string): boolean {
  const q = query.trim().toLowerCase();
  const haystack = [toilet.name, toilet.landmark, toilet.area, toilet.building, toilet.tags.join(" ")]
    .join(" ")
    .toLowerCase();
  if (q && !haystack.includes(q)) return false;
  switch (filter) {
    case "全部":
      return true;
    case "有纸":
      return toilet.hasPaper;
    case "无障碍":
      return toilet.accessible;
    case "24h":
      return toilet.open24h;
    case "坑位多":
      return toilet.stalls >= 12;
    case "母婴室":
      return toilet.babyRoom;
    case "夜间开放":
      return toilet.open24h || toilet.tags.includes("夜间开放");
    case "安静":
      return toilet.tags.includes("安静");
    default:
      return toilet.tags.includes(filter);
  }
}

export function MapPage() {
  const profile = useSessionStore((state) => state.profile);
  const open = useModalStore((state) => state.open);
  const navigateToilet = useNavigateToilet();
  const location = useCurrentLocation();
  const { run, pending } = useTask();

  const selectedId = useUIStore((state) => state.selectedToiletId);
  const selectToilet = useUIStore((state) => state.selectToilet);
  const mapFilter = useUIStore((state) => state.mapFilter);
  const setMapFilter = useUIStore((state) => state.setMapFilter);
  const mapQuery = useUIStore((state) => state.mapQuery);
  const setMapQuery = useUIStore((state) => state.setMapQuery);

  if (!profile) return null;

  const selected =
    profile.toilets.find((item) => item.id === selectedId) ??
    profile.toilets.find((item) => item.id === profile.closestToilet.id) ??
    profile.toilets[0];
  const bond = profile.toiletBonds.find((item) => item.toiletId === selected.id);
  const visible = profile.toilets.filter((toilet) => toiletMatches(toilet, mapQuery, mapFilter));
  const isFavorite = profile.user.favorites.includes(selected.id);

  const toggleFavorite = () =>
    run("favorite", async () => {
      const response = await api.toggleFavorite(selected.id);
      applyAction(response);
    });

  const cycleFilter = () => {
    const next = MAP_FILTERS[(MAP_FILTERS.indexOf(mapFilter) + 1) % MAP_FILTERS.length];
    setMapFilter(next);
    toast(`筛选：${next}`, "🔎", 1200);
  };

  return (
    <div className="tab-page">
      <div className="map-page-head">
        <span className="page-kicker">MAP · 前湖有坑</span>
        <h1>
          最近的坑，
          <br />
          不一定是最好的。
        </h1>
        <p>已接入南昌大学前湖校区地标示例数据；真实开放时间与无障碍情况请以现场为准。</p>
      </div>

      <div className="map-location">
        <span className="map-location__pin">
          <Icon name="location" />
        </span>
        <div>
          <small>当前定位 · 演示数据</small>
          <strong>{location.label}</strong>
        </div>
        <button type="button" onClick={() => open("locationPicker")}>
          手动定位
        </button>
      </div>

      <div className="map-search">
        <Icon name="search" />
        <input
          type="search"
          value={mapQuery}
          placeholder="搜主教学楼 / 图书馆 / 有纸…"
          aria-label="搜索厕所"
          onChange={(event) => setMapQuery(event.target.value)}
        />
        <button className="map-search__filter" type="button" aria-label="切换筛选" onClick={cycleFilter}>
          <Icon name="filter" />
        </button>
      </div>

      <div className="map-filter-row">
        {MAP_FILTERS.map((filter) => (
          <button
            className={cn("filter-chip", mapFilter === filter && "is-active")}
            type="button"
            key={filter}
            onClick={() => setMapFilter(filter)}
          >
            {filter}
          </button>
        ))}
      </div>

      <div className="map-summary">
        <span>{profile.toilets.length} 个示例点位</span>
        <span>有纸 {profile.toilets.filter((item) => item.hasPaper).length}</span>
        <span>无障碍 {profile.toilets.filter((item) => item.accessible).length}</span>
        <span>24h {profile.toilets.filter((item) => item.open24h).length}</span>
      </div>

      <div className="map-canvas" aria-label="前湖校区厕所分布示意图">
        <span className="map-label map-label--one">学府大道</span>
        <span className="map-label map-label--two">图书馆</span>
        <span className="map-label map-label--three">润溪湖</span>
        <span className="map-building-label">前湖校区 · 北院</span>
        <span className="map-water" />
        {profile.toilets
          .filter((toilet) => toiletMatches(toilet, mapQuery, mapFilter))
          .map((toilet) => (
            <button
              className={cn("toilet-pin", toilet.id === selected.id && "is-active")}
              type="button"
              key={toilet.id}
              style={{ left: `${toilet.x}%`, top: `${toilet.y}%` }}
              aria-label={`${toilet.name}，${toilet.distance} 米`}
              onClick={() => selectToilet(toilet.id)}
            >
              <span className="toilet-pin__dot">
                <span>🚽</span>
              </span>
              <span className="toilet-pin__label">{toilet.landmark}</span>
            </button>
          ))}
        <span className="you-marker" style={{ left: `${location.x}%`, top: `${location.y}%` }}>
          <i />
          <span>你在这</span>
        </span>
        <div className="map-tools">
          <button className="map-tool" type="button" aria-label="定位" onClick={() => open("locationPicker")}>
            <Icon name="navigation" />
          </button>
          <button
            className="map-tool"
            type="button"
            aria-label="刷新"
            onClick={() => toast("地图情报已刷新。", "🔄", 1400)}
          >
            <Icon name="refresh" />
          </button>
        </div>
        <span className="map-legend">
          <i />厕所 <i />你
        </span>
      </div>

      <div className="toilet-sheet">
        <div className="toilet-sheet__head">
          <span className="review-place__icon">
            <Icon name="toilet" />
          </span>
          <div>
            <h3>{selected.name}</h3>
            <p>
              {selected.landmark} · {selected.building} {selected.floor} · {selected.openHours}
            </p>
          </div>
          <div className="toilet-head-actions">
            <span className="toilet-sheet__badge">{selected.rating.toFixed(1)} 💩</span>
            <button
              className={cn("toilet-save", isFavorite && "is-on")}
              type="button"
              aria-label={isFavorite ? "取消收藏" : "收藏这个厕所"}
              aria-pressed={isFavorite}
              disabled={pending === "favorite"}
              onClick={toggleFavorite}
            >
              <Icon name="heart" />
            </button>
          </div>
        </div>

        <div className={cn("toilet-bond", !bond && "toilet-bond--empty")}>
          {bond ? (
            <>
              <span>
                你与这里 <strong>Lv.{bond.level} {bond.title}</strong>
              </span>
              <span>
                {bond.checkins} 次 · 连续 {bond.streak} 天 · {bond.todayChecked ? "今日已打卡" : "今日可结算"}
              </span>
              <i>
                <b style={{ ["--bond-progress" as string]: `${bond.progress}%` }} />
              </i>
            </>
          ) : (
            <>
              <span>还没和这个坑位混熟</span>
              <span>首次打卡可获得坑位亲密度和便便币</span>
            </>
          )}
        </div>

        <div className="toilet-facts">
          <span>
            <b>{selected.stalls}</b> 个坑位
          </span>
          <span>{selected.hasPaper ? "有纸" : "无纸"}</span>
          <span>{selected.accessible ? "无障碍" : "普通"}</span>
          <span>{selected.open24h ? "24h" : "非24h"}</span>
        </div>

        {selected.photos?.length ? (
          <div className="toilet-photo-strip">
            {selected.photos.map((photo) => (
              <img src={assetUrl(photo)} alt={`${selected.name} 图片导航`} loading="lazy" key={photo} />
            ))}
          </div>
        ) : null}

        <p className="toilet-note">{selected.notes}</p>

        <div className="toilet-sheet__foot">
          <span className="toilet-distance">
            直线 <strong>{selected.distance}m</strong> · 步行约 {walkingMinutes(selected.distance)} 分钟
          </span>
          <div className="toilet-foot-actions">
            <button className="ghost-mini" type="button" onClick={() => open("routePreview", { toiletId: selected.id })}>
              图片导航
            </button>
            <button
              className="navigate-button"
              type="button"
              onClick={() => void navigateToilet(selected.id)}
            >
              <Icon name="navigation" /> 出发
            </button>
          </div>
        </div>
      </div>

      <div className="nearby-list">
        {profile.toilets
          .filter((toilet) => toiletMatches(toilet, mapQuery, mapFilter))
          .map((toilet) => (
            <button
              className="nearby-row"
              type="button"
              key={toilet.id}
              onClick={() => selectToilet(toilet.id)}
            >
              <span className="nearby-icon">🚽</span>
              <span className="nearby-info">
                <strong>{toilet.name}</strong>
                <span>
                  {toilet.landmark} · {toilet.distance}m · {toilet.hasPaper ? "有纸" : "无纸"}
                  {toilet.accessible ? " · 无障碍" : ""}
                </span>
              </span>
              <span className="nearby-score">{toilet.rating.toFixed(1)} 💩</span>
            </button>
          ))}
        {visible.length === 0 ? (
          <div className="map-empty">
            奶蛙没找到匹配的坑位。
            <br />
            降低一点要求，或者往主教学楼方向走 90 米。
          </div>
        ) : null}
      </div>

      <p className="map-disclaimer">{profile.campus.note}</p>
    </div>
  );
}
