// Profile photo: pick from the phone, crop square with the iPhone's own editor, shrink to a small JPEG,
// upload to the same "avatars" storage as the web app, then save the link (set_my_avatar).
import * as ImagePicker from 'expo-image-picker';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import { chk, supabase } from './supabase';

const fromBase64 = (b64: string) => {
  const bin = globalThis.atob(b64), out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
};

// Returns true when a new photo was saved, false if the person cancelled
export async function pickAndSaveAvatar(uid: string): Promise<boolean> {
  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted && perm.accessPrivileges !== 'limited') throw new Error('photo_permission');
  const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 1 });
  if (res.canceled || !res.assets?.[0]) return false;
  const small = await manipulateAsync(res.assets[0].uri, [{ resize: { width: 320, height: 320 } }], { compress: 0.85, format: SaveFormat.JPEG, base64: true });
  // folder = my own id (what the storage rules check); a new name each time so nothing is overwritten
  const path = `${uid}/avatar-${Date.now()}.jpg`;
  const { error } = await supabase.storage.from('avatars').upload(path, fromBase64(small.base64 || ''), { contentType: 'image/jpeg', upsert: false, cacheControl: '31536000' });
  if (error) throw error;
  const url = supabase.storage.from('avatars').getPublicUrl(path).data.publicUrl;
  chk(await supabase.rpc('set_my_avatar', { p_url: url }));
  return true;
}

export async function removeAvatar() { chk(await supabase.rpc('set_my_avatar', { p_url: null })); }
