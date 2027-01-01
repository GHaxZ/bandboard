"use client";

import { useEffect, useState } from "react";
import { Music, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { OTHER_TAB, useActiveRoleTab } from "@/hooks/useActiveRoleTab";
import { useMediaDrafts } from "@/hooks/useMediaDrafts";
import { useSongMediaLookup } from "@/hooks/useSongMediaLookup";
import { useSongProgress } from "@/hooks/useSongProgress";
import { getStoredMedia, type MediaType } from "@/lib/role-media";
import type { Song } from "@/types/models";
import { getCoverArtUrl } from "./CoverArt";
import { PracticeButton } from "./PracticeButton";
import { PracticeLogCard } from "./PracticeLogCard";
import { NotationSection } from "./song/NotationSection";
import { OtherInstruments } from "./song/OtherInstruments";
import { RoleMediaPanels } from "./song/RoleMediaPanels";
import { VideoSelector } from "./VideoSelector";

interface SongDashboardProps {
  song: Song;
  onRefresh: () => void;
  onDelete?: () => void;
  /** Trash button label — setlist views remove the song instead of deleting it. */
  deleteTitle?: string;
  onPractice?: () => void;
  preferredInstrument?: string;
  activeRole?: string;
  onRoleChange?: (role: string) => void;
}

export function SongDashboard({
  song,
  onRefresh,
  onDelete,
  deleteTitle,
  onPractice,
  preferredInstrument,
  activeRole,
  onRoleChange,
}: SongDashboardProps) {
  const { activeTrackId, setActiveTrackId, selectedOtherTrackId, setSelectedOtherTrackId } =
    useActiveRoleTab(song, preferredInstrument, activeRole);
  const { getDraft, stageDraft } = useMediaDrafts(song, onRefresh);
  const { isLazyLoading } = useSongMediaLookup(song, activeTrackId, onRefresh);
  const { progress: initialProgress, reload: reloadProgress } = useSongProgress(song.id);

  const [isNotationExpanded, setIsNotationExpanded] = useState<Record<string, boolean>>({});
  const [openSlot, setOpenSlot] = useState<{ roleGroupId: string; type: MediaType } | null>(null);
  useEffect(() => () => setOpenSlot(null), [song.id]);

  const coverArtUrl = getCoverArtUrl(song);

  if (!song.roleGroups || song.roleGroups.length === 0) {
    return (
      <div className="text-center py-10 bg-card border border-border rounded-2xl p-6 text-muted-foreground">
        <Music className="w-12 h-12 mx-auto mb-3 text-muted-foreground/40 animate-pulse" />
        <h3 className="font-semibold text-lg text-foreground">No Tracks Found</h3>
        <p className="text-sm mt-1">
          This song doesn&apos;t have any notation or instrument tracks loaded.
        </p>
      </div>
    );
  }

  const standardRoleGroups = song.roleGroups.filter((rg) => rg.role !== "Other");
  const otherRoleGroup = song.roleGroups.find((rg) => rg.role === "Other");
  const otherTracks = otherRoleGroup?.tracks || [];

  function handleTabChange(val: string) {
    setActiveTrackId(val);
    const rg = song.roleGroups.find((g) => g.id === val);
    if (rg) {
      onRoleChange?.(rg.role);
    } else if (val === OTHER_TAB) {
      onRoleChange?.("Other");
    }
  }

  return (
    <Card className="border-border bg-card overflow-hidden rounded-2xl shadow-xl">
      <CardHeader className="border-b border-border py-5 px-6 flex items-center gap-4">
        {coverArtUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={coverArtUrl}
            alt=""
            className="w-24 h-24 rounded-xl object-cover border border-border flex-shrink-0"
          />
        )}
        <div className="min-w-0 flex-1">
          <CardTitle className="text-xl font-heading font-bold text-foreground truncate">
            {song.title}
          </CardTitle>
          <CardDescription className="text-muted-foreground text-xs mt-0.5 font-medium truncate">
            by {song.artist}
          </CardDescription>
          {onPractice && (
            <div className="mt-3">
              <PracticeButton onClick={onPractice} />
            </div>
          )}
        </div>
        {onDelete && (
          <Button
            variant="danger-subtle"
            size="icon"
            onClick={onDelete}
            className="rounded-xl h-9 w-9 shrink-0"
            title={deleteTitle ?? "Delete Song"}
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        )}
      </CardHeader>

      <CardContent className="p-6">
        <Tabs value={activeTrackId} onValueChange={handleTabChange} className="w-full">
          <div className="overflow-x-auto pb-2 -mx-2 px-2 scrollbar-none">
            <TabsList className="bg-background border border-border p-1 rounded-xl h-auto flex w-max min-w-full">
              {standardRoleGroups.map((rg) => (
                <TabsTrigger
                  key={rg.id}
                  value={rg.id}
                  className="px-4 py-2 text-xs font-bold rounded-xl data-[state=active]:bg-muted data-[state=active]:text-foreground text-muted-foreground border border-transparent data-[state=active]:border-dialog-border hover:text-foreground transition-all cursor-pointer"
                >
                  {rg.role}
                </TabsTrigger>
              ))}

              {otherTracks.length > 0 && (
                <TabsTrigger
                  value={OTHER_TAB}
                  className="px-4 py-2 text-xs font-bold rounded-xl data-[state=active]:bg-muted data-[state=active]:text-foreground text-muted-foreground border border-transparent data-[state=active]:border-dialog-border hover:text-foreground transition-all cursor-pointer"
                >
                  Other Instruments
                </TabsTrigger>
              )}
            </TabsList>
          </div>

          {standardRoleGroups.map((roleGroup) => (
            <TabsContent
              key={roleGroup.id}
              value={roleGroup.id}
              className="mt-6 space-y-6 focus-visible:ring-0 focus-visible:outline-none"
            >
              <NotationSection
                song={song}
                roleGroup={roleGroup}
                expanded={isNotationExpanded}
                onToggle={(trackId, isExpanded) =>
                  setIsNotationExpanded((prev) => ({ ...prev, [trackId]: isExpanded }))
                }
              />
              <RoleMediaPanels
                song={song}
                roleGroup={roleGroup}
                getDraft={getDraft}
                coverArtUrl={coverArtUrl}
                isLazyLoading={isLazyLoading}
                onOpen={(type) => setOpenSlot({ roleGroupId: roleGroup.id, type })}
              />
            </TabsContent>
          ))}

          {otherTracks.length > 0 && (
            <TabsContent value={OTHER_TAB} className="mt-6 focus-visible:ring-0 focus-visible:outline-none">
              <OtherInstruments
                tracks={otherTracks}
                selectedTrackId={selectedOtherTrackId}
                onSelect={setSelectedOtherTrackId}
              />
            </TabsContent>
          )}
        </Tabs>

        {/* One log per song, so it lives outside the instrument tabs: inactive
            tabs unmount and would take unsaved notes with them. */}
        <PracticeLogCard
          key={song.id}
          songId={song.id}
          initialStatus={initialProgress?.status}
          initialNotes={initialProgress?.notes ?? ""}
          initialSpeed={initialProgress?.speed}
          onSaveSuccess={async () => {
            await reloadProgress();
            onRefresh();
          }}
          className="mt-6 border-border/60 bg-background/60"
          showPrivateIndicator
        />
      </CardContent>

      {openSlot &&
        (() => {
          const { roleGroupId, type } = openSlot;
          const roleGroup = song.roleGroups.find((rg) => rg.id === roleGroupId);
          const stored = getStoredMedia(song, roleGroup, type);
          const role = roleGroup?.role ?? "Other";
          return (
            <VideoSelector
              isOpen
              onClose={() => setOpenSlot(null)}
              trackId={roleGroupId}
              type={type}
              role={role}
              instrumentName={role}
              currentUrl={stored.url}
              currentCustomTrackId={stored.customTrackId}
              currentCustomTrack={stored.customTrack}
              songTitle={song.title}
              songArtist={song.artist}
              draft={getDraft(roleGroupId, type)}
              onDraftChange={(draft) => stageDraft(roleGroupId, type, draft)}
            />
          );
        })()}
    </Card>
  );
}
