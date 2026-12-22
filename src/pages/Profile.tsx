import { uiError, uiText } from '@/lib/ui-locale';
import { profileName } from '@/lib/locale';
import { useState, useEffect } from 'react';
import { Layout } from '@/components/Layout';
import { useOrganization } from '@/hooks/useOrganization';
import { useAuth } from '@/hooks/useAuth';
import { useTranslation } from '@/lib/i18n';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { NameInput } from '@/components/NameInput';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { Bell, SpinnerGap, UploadSimple } from '@phosphor-icons/react';
import { Link } from 'react-router-dom';

export default function Profile() {
  const { locale: orgLocale, userProfile, organization, refetch, loading: profileLoading } = useOrganization();
  const { user } = useAuth();
  const { t } = useTranslation(orgLocale as any);

  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  
  // Personal info
  const [fullName, setFullName] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  
  // Preferences
  const [userLocale, setUserLocale] = useState('inherit');
  const [timezone, setTimezone] = useState('');

  useEffect(() => {
    if (userProfile) {
      setFullName(userProfile.full_name || '');
      setFirstName(userProfile.first_name || '');
      setLastName(userProfile.last_name || '');
      setEmail(userProfile.email || '');
      setAvatarUrl(userProfile.avatar_url || '');
      setUserLocale(userProfile.locale || 'inherit');
      setTimezone(userProfile.timezone || organization?.timezone || 'America/Sao_Paulo');
    }
  }, [userProfile, organization]);

  const handleAvatarUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    try {
      setUploading(true);
      
      if (!event.target.files || event.target.files.length === 0) {
        return;
      }

      const file = event.target.files[0];
      if (!user?.id) throw new Error('not_authenticated');
      if (!file.type.startsWith('image/')) throw new Error(uiText('Escolha uma imagem (PNG, JPG ou WEBP).'));
      if (file.size > 5 * 1024 * 1024) throw new Error(uiText('A imagem precisa ter até 5 MB.'));
      const fileExt = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
      // Pasta própria das fotos de perfil: cada pessoa grava só na pasta com o próprio id de login.
      const filePath = `${user.id}/${Date.now()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from('user-avatars')
        .upload(filePath, file, { contentType: file.type, cacheControl: '3600' });

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('user-avatars')
        .getPublicUrl(filePath);

      setAvatarUrl(publicUrl);
      // Salva a foto na hora (antes só ia junto com "Salvar") e atualiza o menu.
      if (userProfile?.id) {
        const { error: saveError } = await supabase
          .from('users')
          .update({ avatar_url: publicUrl })
          .eq('id', userProfile.id)
          .eq('auth_user_id', user.id);
        if (saveError) throw new Error(t('profile.saveFailed'));
        await refetch();
      }
      
      toast({
        title: t('profile.avatarUploaded'),
        description: t('profile.avatarUploadedDesc'),
      });
    } catch (error: any) {
      toast({
        title: t('common.error'),
        description: uiError(error.message),
        variant: 'destructive',
      });
    } finally {
      setUploading(false);
    }
  };

  const handleSaveProfile = async () => {
    try {
      setLoading(true);

      if (!userProfile?.id || !user?.id) throw new Error(t('profile.unavailable'));

      // Prepare data based on locale
      const updateData: any = {
        avatar_url: avatarUrl || null,
        locale: userLocale === 'inherit' ? null : userLocale,
        timezone,
      };

      Object.assign(updateData, profileName(fullName, firstName, lastName));

      const { data: saved, error } = await supabase
        .from('users')
        .update(updateData)
        .eq('id', userProfile.id)
        .eq('auth_user_id', user.id)
        .select('id,locale')
        .single();

      if (error || !saved) throw new Error(t('profile.saveFailed'));
      await refetch();

      toast({
        title: t('profile.saved'),
        description: t('profile.savedDesc'),
      });


    } catch (error: any) {
      toast({
        title: t('common.error'),
        description: uiError(error.message),
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleChangePassword = async () => {
    if (newPassword.length < 8) {
      toast({ title: t('common.error'), description: t('profile.passwordTooShort'), variant: 'destructive' });
      return;
    }
    if (newPassword !== confirmPassword) {
      toast({ title: t('common.error'), description: t('profile.passwordMismatch'), variant: 'destructive' });
      return;
    }
    try {
      setSavingPassword(true);
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;
      setNewPassword('');
      setConfirmPassword('');
      toast({ title: t('profile.passwordUpdated'), description: t('profile.passwordUpdatedDesc') });
    } catch (error: any) {
      toast({ title: t('common.error'), description: uiError(error.message), variant: 'destructive' });
    } finally {
      setSavingPassword(false);
    }
  };

  const getInitials = () => {
    if (fullName) {
      const parts = fullName.split(' ');
      return parts.length >= 2 
        ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
        : parts[0][0].toUpperCase();
    }
    return email[0]?.toUpperCase() || '?';
  };

  return (
    <Layout>
      <div className="flex flex-col h-full">
        <div className="border-b bg-background/95 backdrop-blur">
          <div className="px-6 py-4">
            <h1 className="text-2xl font-bold text-foreground">{t('profile.title')}</h1>
          </div>
        </div>

        <div className="flex-1 overflow-auto p-6">
          <div className="max-w-2xl mx-auto space-y-6">
            {/* Personal Information */}
            <Card>
              <CardHeader>
                <CardTitle>{t('profile.personalInfo')}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Avatar */}
                <div className="flex items-center gap-4">
                  <Avatar className="h-20 w-20">
                    <AvatarImage src={avatarUrl} />
                    <AvatarFallback>{getInitials()}</AvatarFallback>
                  </Avatar>
                  <div>
                    <Label htmlFor="avatar" className="cursor-pointer">
                      <div className="flex items-center gap-2 px-4 py-2 border rounded-md hover:bg-accent">
                        {uploading ? (
                           <SpinnerGap className="h-4 w-4 animate-spin" />
                        ) : (
                          <UploadSimple className="h-4 w-4" />
                        )}
                        <span>{t('profile.uploadAvatar')}</span>
                      </div>
                    </Label>
                    <Input
                      id="avatar"
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleAvatarUpload}
                      disabled={uploading}
                    />
                  </div>
                </div>

                {/* Name Input */}
                <NameInput
                  locale={orgLocale as 'pt-BR' | 'en-US'}
                  countryCode="BR"
                  fullName={fullName}
                  firstName={firstName}
                  lastName={lastName}
                  onFullNameChange={setFullName}
                  onFirstNameChange={setFirstName}
                  onLastNameChange={setLastName}
                  required
                />

                {/* Email */}
                <div className="space-y-2">
                  <Label htmlFor="email">{t('auth.email')}</Label>
                  <Input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled
                  />
                  <p className="text-sm text-muted-foreground">{t('profile.emailCannotChange')}</p>
                </div>
              </CardContent>
            </Card>

            {/* Preferences */}
            <Card>
              <CardHeader>
                <CardTitle>{t('profile.preferences')}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Language */}
                <div className="space-y-2">
                  <Label htmlFor="locale">{t('profile.language')}</Label>
                  <Select value={userLocale} onValueChange={setUserLocale}>
                    <SelectTrigger id="locale">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="inherit">{t('profile.inheritLocale')}</SelectItem>
                      <SelectItem value="pt-BR">{t('profile.portuguese')}</SelectItem>
                      <SelectItem value="en-US">English (US)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Timezone */}
                <div className="space-y-2">
                  <Label htmlFor="timezone">{t('profile.timezone')}</Label>
                  <Select value={timezone} onValueChange={setTimezone}>
                    <SelectTrigger id="timezone">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="America/Sao_Paulo">America/São Paulo (BRT)</SelectItem>
                      <SelectItem value="America/New_York">America/New York (EST)</SelectItem>
                      <SelectItem value="America/Los_Angeles">America/Los Angeles (PST)</SelectItem>
                      <SelectItem value="Europe/London">Europe/London (GMT)</SelectItem>
                      <SelectItem value="Europe/Paris">Europe/Paris (CET)</SelectItem>
                      <SelectItem value="Asia/Tokyo">Asia/Tokyo (JST)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </CardContent>
            </Card>

            {/* Notificações: atalho para a tela de preferências (fora de Configurações, que só o admin acessa) */}
            <Card>
              <CardContent className="flex flex-wrap items-center justify-between gap-3 pt-6">
                <div>
                  <p className="font-semibold">{uiText('Notificações')}</p>
                  <p className="text-sm text-muted-foreground">{uiText('Escolha o que você quer receber')}</p>
                </div>
                <Button variant="outline" asChild>
                  <Link to="/notifications/preferences">
                    <Bell size={16} className="mr-2" />
                    {uiText('Configurar notificações')}
                  </Link>
                </Button>
              </CardContent>
            </Card>

            {/* Security */}
            <Card>
              <CardHeader>
                <CardTitle>{t('profile.security')}</CardTitle>
                <CardDescription>{t('profile.passwordHint')}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="new-password">{t('profile.newPassword')}</Label>
                  <Input
                    id="new-password"
                    type="password"
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="confirm-password">{t('profile.confirmPassword')}</Label>
                  <Input
                    id="confirm-password"
                    type="password"
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                  />
                </div>
                <div className="flex justify-end">
                  <Button
                    variant="outline"
                    onClick={handleChangePassword}
                    disabled={savingPassword || !newPassword || !confirmPassword}
                  >
                    {savingPassword && <SpinnerGap className="mr-2 h-4 w-4 animate-spin" />}
                    {t('profile.changePassword')}
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Organizations */}
            <Card>
              <CardHeader>
                <CardTitle>{t('profile.organizations')}</CardTitle>
              </CardHeader>
              <CardContent>
                {organization && (
                  <div className="flex items-center gap-3 p-3 border rounded-lg">
                    <div className="flex-1">
                      <p className="font-medium text-foreground">{organization.name}</p>
                      <p className="text-sm text-muted-foreground">{organization.slug}</p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Save Button */}
            <div className="flex justify-end">
              <Button onClick={handleSaveProfile} disabled={loading || profileLoading || !userProfile?.id}>
                {loading && <SpinnerGap className="mr-2 h-4 w-4 animate-spin" />}
                {t('common.save')}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
