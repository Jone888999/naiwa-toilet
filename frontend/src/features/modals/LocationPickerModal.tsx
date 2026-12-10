import { FAKE_LOCATIONS } from "../../shared/data/catalog";
import { useModalStore } from "../../shared/stores/modal";
import { toast } from "../../shared/stores/toast";
import { useUIStore } from "../../shared/stores/ui";
import { Icon, Sheet } from "../../shared/ui/primitives";

export function LocationPickerModal() {
  const close = useModalStore((state) => state.close);
  const locationId = useUIStore((state) => state.locationId);
  const setLocation = useUIStore((state) => state.setLocation);

  return (
    <Sheet
      title="当前定位"
      subtitle="演示版本不调用系统 GPS；下面三个位置都是假数据，用来演示交互。"
      className="modal-sheet--location"
    >
      <div className="location-list">
        {FAKE_LOCATIONS.map((location) => (
          <button
            className={`location-row ${locationId === location.id ? "is-active" : ""}`}
            type="button"
            key={location.id}
            onClick={() => {
              setLocation(location.id);
              close();
              toast(`当前定位已切换为「${location.short}」`, "📍", 2200);
            }}
          >
            <span className="location-row__pin">
              <Icon name="location" />
            </span>
            <span>
              <strong>{location.label}</strong>
              <small>{location.id === "main" ? "默认 · 主教学楼附近" : "手动选择 · 演示定位"}</small>
            </span>
            {locationId === location.id ? <Icon name="check" /> : <Icon name="chevron-right" />}
          </button>
        ))}
      </div>
      <p className="badge-tip">真正的地图定位和导航不在 MVP 范围内；这里只改变“当前定位”文案和示意点位置。</p>
      <div className="modal-actions">
        <button className="primary-button" type="button" onClick={close}>
          保持当前定位
        </button>
      </div>
    </Sheet>
  );
}
