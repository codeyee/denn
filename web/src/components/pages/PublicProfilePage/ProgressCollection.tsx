import { ContentCard } from "@/components/common/cards/ContentCard";
import type { PublicProgressItem } from "@/lib/types";
import { ProfileCardIndicators } from "./ProfileIndicators";
import {
  PROFILE_CONTENT_GRID_CLASS,
  ProfileCardMetadata,
} from "./ProfileCardMetadata";
import { ProgressList, progressLabel } from "./ProgressList";
import {
  formatProfileDate,
  getProfileContentAttribution,
  profileContentCardItem,
} from "./utils";

export function ProgressCollection({
  items,
  view,
}: {
  items: PublicProgressItem[];
  view: "grid" | "list";
}) {
  return view === "list" ? (
    <ProgressList items={items} />
  ) : (
    <ProgressGrid items={items} />
  );
}

function ProgressGrid({ items }: { items: PublicProgressItem[] }) {
  return (
    <div className={PROFILE_CONTENT_GRID_CLASS}>
      {items.map((item) => (
        <ContentCard
          key={item.id}
          item={profileContentCardItem(item.content)}
          showAddToList={false}
          badgeSlot={
            item.rating || item.is_favorite ? (
              <ProfileCardIndicators
                rating={
                  item.rating ? Number(item.rating.score) : null
                }
                review={
                  item.rating?.review
                    ? {
                        contentId: item.content.id,
                        title: item.content.title,
                      }
                    : null
                }
                isFavorite={item.is_favorite}
              />
            ) : null
          }
          metadataSlot={
            <ProfileCardMetadata
              attribution={getProfileContentAttribution(item.content)}
              date={`${progressLabel(item.status)} · ${formatProfileDate(item.updated_at)}`}
            />
          }
        />
      ))}
    </div>
  );
}
