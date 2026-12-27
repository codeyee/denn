import { ContentCard } from "@/components/common/cards/ContentCard";
import { ListCard } from "@/components/common/cards/ListCard";
import type {
  PublicCompletedItem,
  PublicFavorite,
  PublicListSummary,
} from "@/lib/types";
import {
  formatProfileDate,
  getProfileContentAttribution,
  profileContentCardItem,
  profileListCardItem,
} from "./utils";
import { ProfileCardIndicators } from "./ProfileIndicators";
import {
  PROFILE_CONTENT_GRID_CLASS,
  ProfileCardMetadata,
} from "./ProfileCardMetadata";

export function CompletedGrid({
  items,
}: {
  items: PublicCompletedItem[];
}) {
  return (
    <div className={PROFILE_CONTENT_GRID_CLASS}>
      {items.map((item) => (
        <ContentCard
          key={item.content.id}
          item={profileContentCardItem(item.content)}
          showAddToList={false}
          badgeSlot={
            item.score || item.is_favorite ? (
              <ProfileCardIndicators
                rating={item.score ? Number(item.score) : null}
                isFavorite={item.is_favorite}
              />
            ) : null
          }
          metadataSlot={
            <ProfileCardMetadata
              attribution={getProfileContentAttribution(item.content)}
              date={`Completed ${formatProfileDate(item.completed_at)}`}
            />
          }
        />
      ))}
    </div>
  );
}

export function FavoriteGrid({ items }: { items: PublicFavorite[] }) {
  return (
    <div className={PROFILE_CONTENT_GRID_CLASS}>
      {items.map((item) => (
        <ContentCard
          key={item.content.id}
          item={profileContentCardItem(item.content)}
          showAddToList={false}
          badgeSlot={
            <ProfileCardIndicators
              rating={item.score ? Number(item.score) : null}
              isFavorite
            />
          }
        />
      ))}
    </div>
  );
}

export function PublicListGrid({ lists }: { lists: PublicListSummary[] }) {
  return (
    <div className={PROFILE_CONTENT_GRID_CLASS}>
      {lists.map((list) => (
        <ListCard
          key={list.id}
          list={profileListCardItem(list)}
          badgeSlot={
            <span className="rounded-full bg-black/70 px-2.5 py-1 text-xs font-semibold capitalize text-white">
              {list.role}
            </span>
          }
        />
      ))}
    </div>
  );
}
