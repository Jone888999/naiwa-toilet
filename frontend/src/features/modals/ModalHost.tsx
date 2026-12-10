import { useModalStore } from "../../shared/stores/modal";
import { EditProfileModal } from "./EditProfileModal";
import { CheckinModal, LevelUpModal, PetShopModal, PetStageModal, RenamePetModal, WelcomeModal } from "./GameModals";
import { LocationPickerModal } from "./LocationPickerModal";
import {
  AvatarDetailModal,
  AvatarGalleryModal,
  BadgeDetailModal,
  FavoritesModal,
  FollowingModal,
  HistoryModal,
  LevelsModal,
  MyFrogsModal,
  PersonalInfoModal,
  ReviewDetailModal,
  StatDetailModal,
  ZodiacDetailModal,
} from "./ProfileModals";
import { SettingsModal } from "./SettingsModal";
import {
  AboutModal,
  ApiInfoModal,
  ComposeModal,
  InviteModal,
  NavModal,
  NotificationsModal,
  PaperSosModal,
  PostCommentModal,
  RoutePreviewModal,
  ServiceModal,
} from "./SocialModals";

export function ModalHost() {
  const modal = useModalStore((state) => state.modal);
  if (!modal) return null;

  switch (modal.kind) {
    case "settings":
      return <SettingsModal />;
    case "editProfile":
      return <EditProfileModal />;
    case "personalInfo":
      return <PersonalInfoModal />;
    case "avatarGallery":
      return <AvatarGalleryModal />;
    case "history":
      return <HistoryModal />;
    case "favorites":
      return <FavoritesModal />;
    case "following":
      return <FollowingModal />;
    case "myFrogs":
      return <MyFrogsModal />;
    case "locationPicker":
      return <LocationPickerModal />;
    case "levels":
      return <LevelsModal />;
    case "levelUp":
      return <LevelUpModal level={modal.props.level} />;
    case "badgeDetail":
      return <BadgeDetailModal badgeId={modal.props.badgeId} />;
    case "statDetail":
      return <StatDetailModal stat={modal.props.stat} />;
    case "avatarDetail":
      return <AvatarDetailModal avatarId={modal.props.avatarId} />;
    case "zodiacDetail":
      return <ZodiacDetailModal zodiacId={modal.props.zodiacId} />;
    case "checkin":
      return <CheckinModal toiletId={modal.props.toiletId} />;
    case "petShop":
      return <PetShopModal />;
    case "renamePet":
      return <RenamePetModal />;
    case "compose":
      return <ComposeModal />;
    case "postComment":
      return <PostCommentModal postId={modal.props.postId} />;
    case "notifications":
      return <NotificationsModal />;
    case "reviewDetail":
      return <ReviewDetailModal reviewId={modal.props.reviewId} />;
    case "invite":
      return <InviteModal />;
    case "paperSos":
      return <PaperSosModal />;
    case "service":
      return <ServiceModal index={modal.props.index} />;
    case "about":
      return <AboutModal />;
    case "apiInfo":
      return <ApiInfoModal />;
    case "routePreview":
      return <RoutePreviewModal toiletId={modal.props.toiletId} />;
    case "nav":
      return <NavModal toiletId={modal.props.toiletId} />;
    case "welcome":
      return <WelcomeModal />;
    case "petStage":
      return <PetStageModal stage={modal.props.stage} />;
    default:
      return null;
  }
}
