import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ExpandableListItem } from "./ExpandableListItem";
import { ReactNode } from "react";

interface ReorderableListItemProps {
  id: number;
  activeId: number | null;
  title: string;
  description?: string;
  subDescription?: string;
  image?: string | null | undefined;
  imageAlt?: string | null | undefined;
  imageFullHeight?: boolean;
  isArtworkBlurred?: boolean;
  leadingContent?: ReactNode;
}

export function ReorderableListItem({
  id,
  activeId,
  ...props
}: ReorderableListItemProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
  } = useSortable({
    id: id,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition: transition || "transform 200ms ease",
  };

  const isDragging = activeId === id;

  return (
    <div
      ref={setNodeRef}
      data-list-item-id={id}
      style={style}
      {...attributes}
      {...listeners}
      className={`${isDragging ? "cursor-grabbing opacity-0" : "cursor-grab animate-reorder-wiggle"}`}
    >
      <ExpandableListItem
        {...props}
        image={props.image ?? undefined}
        imageAlt={props.imageAlt ?? undefined}
      />
    </div>
  );
}
