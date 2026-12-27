import { ListItem } from "@/lib/types";
import type { ListViewActionProps } from "../listViewActions";
import { VerticalList } from "../../../../common/lists/VerticalList";
import { ListItemRenderer } from "../ListItemRenderer";

interface FlatListViewProps extends ListViewActionProps {
  items: ListItem[];
}

export function FlatListView({
  items,
  highlightedItemId,
  list,
  currentUserId,
  onToggleStatus,
  onDelete,
  onRate,
  shouldInviteToRate,
}: FlatListViewProps) {
  return (
    <VerticalList>
      {items.map((item) => (
        <ListItemRenderer
          key={item.id}
          item={item}
          activeId={null}
          isHighlighted={item.id === highlightedItemId}
          isReorderMode={false}
          list={list}
          currentUserId={currentUserId}
          onToggleStatus={onToggleStatus}
          onDelete={onDelete}
          onRate={onRate}
          shouldInviteToRate={shouldInviteToRate}
        />
      ))}
    </VerticalList>
  );
}
