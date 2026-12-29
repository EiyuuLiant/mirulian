"use client";

import { useState, useTransition } from "react";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { updateProfile } from "@/actions/profile";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import type { Profile } from "@/types/database";

export function ProfileForm({
  profile,
  email,
}: {
  profile: Profile;
  email: string | null;
}) {
  const [username, setUsername] = useState(profile.username);
  const [displayName, setDisplayName] = useState(profile.display_name ?? "");
  const [bio, setBio] = useState(profile.bio ?? "");
  const [isPublic, setIsPublic] = useState(profile.is_public);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [isSaving, startSaving] = useTransition();

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    startSaving(async () => {
      const result = await updateProfile({
        username,
        display_name: displayName.trim() || null,
        bio: bio.trim() || null,
        is_public: isPublic,
      });

      if (!result.ok) {
        setFieldErrors(result.fieldErrors ?? {});
        toast.error(result.error);
        return;
      }

      setUsername(result.profile.username);
      setDisplayName(result.profile.display_name ?? "");
      setBio(result.profile.bio ?? "");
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
          Kelola identitas akun dan preferensi visibilitas koleksimu.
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

          <div className="flex items-start justify-between gap-4 rounded-xl border border-border/60 bg-muted/20 p-3.5">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <Label htmlFor="profile-is-public" className="cursor-pointer">
                  Profil Publik
                </Label>
                <Badge variant="outline">Coming in V2</Badge>
              </div>
              <p className="text-xs text-muted-foreground">
                Izinkan pengguna lain melihat koleksi &amp; opini pribadimu lewat
                halaman profil publik pada rilis V2.
              </p>
            </div>
            <Switch
              id="profile-is-public"
              checked={isPublic}
              onCheckedChange={setIsPublic}
            />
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
