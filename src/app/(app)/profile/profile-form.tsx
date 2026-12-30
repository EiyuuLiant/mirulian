"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import {
  Check,
  Copy,
  ExternalLink,
  Loader2,
  Save,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { updateProfile } from "@/actions/profile";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { UserAvatar } from "@/components/user-avatar";
import type { Profile } from "@/types/database";

export function ProfileForm({
  profile,
  email,
}: {
  profile: Profile;
  email: string | null;
}) {
  const [savedUsername, setSavedUsername] = useState(profile.username);
  const [username, setUsername] = useState(profile.username);
  const [displayName, setDisplayName] = useState(profile.display_name ?? "");
  const [bio, setBio] = useState(profile.bio ?? "");
  const [avatarUrl, setAvatarUrl] = useState(profile.avatar_url ?? "");
  const [isPublic, setIsPublic] = useState(profile.is_public);
  const [copied, setCopied] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [isSaving, startSaving] = useTransition();

  const publicPath = `/u/${savedUsername}`;
  const isUsernameDirty =
    username.trim().toLowerCase() !== savedUsername.toLowerCase();

  async function handleCopyLink() {
    try {
      const fullUrl = new URL(publicPath, window.location.origin).toString();
      await navigator.clipboard.writeText(fullUrl);
      setCopied(true);
      toast.success("Link profil publik disalin!");
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Gagal menyalin link. Silakan salin manual dari address bar.");
    }
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    startSaving(async () => {
      const result = await updateProfile({
        username,
        display_name: displayName.trim() || null,
        bio: bio.trim() || null,
        avatar_url: avatarUrl.trim() || null,
        is_public: isPublic,
      });

      if (!result.ok) {
        setFieldErrors(result.fieldErrors ?? {});
        toast.error(result.error);
        return;
      }

      setSavedUsername(result.profile.username);
      setUsername(result.profile.username);
      setDisplayName(result.profile.display_name ?? "");
      setBio(result.profile.bio ?? "");
      setAvatarUrl(result.profile.avatar_url ?? "");
      setIsPublic(result.profile.is_public);
      setFieldErrors({});
      toast.success("Profil berhasil diperbarui!");
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Edit Profil</CardTitle>
        <CardDescription>
          Kelola identitas akun, foto profil, dan preferensi visibilitas
          koleksimu.
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-5">
          {email && (
            <div className="space-y-1">
              <p className="text-sm font-medium leading-none">Email</p>
              <p className="text-xs text-muted-foreground">{email}</p>
            </div>
          )}

          <div className="flex flex-col gap-4 rounded-xl border border-border/60 bg-muted/20 p-3.5 sm:flex-row sm:items-center">
            <UserAvatar
              avatarUrl={avatarUrl}
              displayName={displayName}
              username={username}
              size="lg"
            />
            <div className="min-w-0 flex-1 space-y-2">
              <Label htmlFor="profile-avatar-url">
                URL Foto Profil{" "}
                <span className="font-normal text-muted-foreground">
                  (opsional)
                </span>
              </Label>
              <div className="flex gap-2">
                <Input
                  id="profile-avatar-url"
                  name="avatar_url"
                  type="url"
                  value={avatarUrl}
                  onChange={(event) => setAvatarUrl(event.target.value)}
                  placeholder="https://contoh.com/avatar.jpg"
                  maxLength={500}
                  aria-invalid={Boolean(fieldErrors.avatar_url?.length)}
                />
                {avatarUrl && (
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() => setAvatarUrl("")}
                    aria-label="Hapus URL foto profil"
                  >
                    <X aria-hidden="true" />
                  </Button>
                )}
              </div>
              {fieldErrors.avatar_url?.[0] ? (
                <p className="text-xs text-destructive">
                  {fieldErrors.avatar_url[0]}
                </p>
              ) : (
                <p className="text-xs text-muted-foreground">
                  Wajib diawali https://. Jika dikosongkan atau gagal dimuat,
                  avatar inisial akan ditampilkan.
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="profile-username">Username</Label>
              <Input
                id="profile-username"
                name="username"
                type="text"
                autoComplete="username"
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                placeholder="contoh: otaku_id"
                required
                maxLength={24}
                aria-invalid={Boolean(fieldErrors.username?.length)}
              />
              {fieldErrors.username?.[0] ? (
                <p className="text-xs text-destructive">
                  {fieldErrors.username[0]}
                </p>
              ) : (
                <p className="text-xs text-muted-foreground">
                  Huruf kecil, angka, dan underscore (3–24 karakter).
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="profile-display-name">Nama Tampilan</Label>
              <Input
                id="profile-display-name"
                name="display_name"
                type="text"
                autoComplete="name"
                value={displayName}
                onChange={(event) => setDisplayName(event.target.value)}
                placeholder="Nama yang tampil di profil"
                maxLength={50}
                aria-invalid={Boolean(fieldErrors.display_name?.length)}
              />
              {fieldErrors.display_name?.[0] && (
                <p className="text-xs text-destructive">
                  {fieldErrors.display_name[0]}
                </p>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="profile-bio">Bio Singkat</Label>
              <span className="text-xs text-muted-foreground tabular-nums">
                {bio.length}/300
              </span>
            </div>
            <Textarea
              id="profile-bio"
              name="bio"
              rows={3}
              value={bio}
              onChange={(event) => setBio(event.target.value)}
              placeholder="Ceritakan sedikit tentang genre atau selera animemu..."
              maxLength={300}
              aria-invalid={Boolean(fieldErrors.bio?.length)}
            />
            {fieldErrors.bio?.[0] && (
              <p className="text-xs text-destructive">{fieldErrors.bio[0]}</p>
            )}
          </div>

          <div className="space-y-3 rounded-xl border border-border/60 bg-muted/20 p-3.5">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <Label htmlFor="profile-is-public" className="cursor-pointer">
                  Profil Publik
                </Label>
                <p className="text-xs text-muted-foreground">
                  Izinkan pengunjung lain melihat koleksi non-privat dan opini
                  Memory Card kamu. Anime yang ditandai &ldquo;Sembunyikan dari
                  Publik&rdquo; tetap rahasia.
                </p>
              </div>
              <Switch
                id="profile-is-public"
                checked={isPublic}
                onCheckedChange={setIsPublic}
              />
            </div>

            <div className="flex flex-col gap-2.5 border-t border-border/50 pt-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0 space-y-0.5">
                <p className="truncate font-mono text-xs text-foreground">
                  {publicPath}
                </p>
                {isUsernameDirty && (
                  <p className="text-[11px] text-amber-400">
                    Simpan profil untuk mengaktifkan username baru.
                  </p>
                )}
              </div>
              <div className="flex flex-wrap gap-2 shrink-0">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleCopyLink}
                >
                  {copied ? (
                    <Check aria-hidden="true" />
                  ) : (
                    <Copy aria-hidden="true" />
                  )}
                  <span>{copied ? "Disalin" : "Salin Link"}</span>
                </Button>
                <Link
                  href={publicPath}
                  className={buttonVariants({ variant: "secondary", size: "sm" })}
                >
                  <ExternalLink aria-hidden="true" />
                  <span>
                    {isPublic ? "Lihat Profil Publik" : "Pratinjau Profil"}
                  </span>
                </Link>
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-1">
            <Button type="submit" disabled={isSaving}>
              {isSaving ? (
                <Loader2 className="animate-spin" aria-hidden="true" />
              ) : (
                <Save aria-hidden="true" />
              )}
              <span>Simpan Profil</span>
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
