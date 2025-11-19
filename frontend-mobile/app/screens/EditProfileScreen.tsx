import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, TextInput, TouchableOpacity, Image, ScrollView, Alert } from 'react-native';
import MESSAGES from '../utils/messages';
import { useToast } from '../components/ToastProvider';
import { useSafeAreaInsets , SafeAreaView } from 'react-native-safe-area-context';

import * as ImagePicker from 'expo-image-picker';
import axios from 'axios';
import API from '@/config/api';
import { StackScreenProps } from '@react-navigation/stack';
import { useAuthStore } from '@/store/authStore';

const round2Icon = require('../../assets/images/Round2.png');
const returnIcon = require('../../assets/images/Return.png');
const dianeIcon = require('../../assets/images/Diane Carolina.png');

type RootStackParamList = {
  Settings: undefined;
  EditProfile: undefined;
};

type Props = StackScreenProps<RootStackParamList, 'EditProfile'>;

const EditProfileScreen: React.FC<Props> = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const headerTop = Math.max(8, insets.top + 6);
  const user = useAuthStore((s: any) => s.user);
  const setUser = useAuthStore((s: any) => s.setUser);

  const [name, setName] = useState(user?.name ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const token = useAuthStore((s: any) => s.token);
  const { showToast } = useToast();

  
  // use shared avatar state so updates reflect across screens
  const avatarUri = useAuthStore((s) => s.avatarUri);
  const setAvatarUri = useAuthStore((s) => s.setAvatarUri);
  const makeAbsolute = (returned: string) => {
    const absolute = returned.startsWith('http') ? returned : `${API}${returned}`;
    // add cache buster so Image component refetches updated file
    const ts = Date.now();
    return absolute.includes('?') ? `${absolute}&ts=${ts}` : `${absolute}?ts=${ts}`;
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={[styles.headerRow, { paddingTop: headerTop, paddingHorizontal: 20, minHeight: headerTop + 44 }]}> 
        <TouchableOpacity accessibilityLabel="Voltar" style={[styles.backButton, { position: 'absolute', left: 20, top: headerTop }]} onPress={() => navigation.goBack()}>
          <Image source={returnIcon} style={styles.backImage} />
        </TouchableOpacity>
  <View style={[styles.headerTitleWrap, { height: 44, top: headerTop }]} pointerEvents="none">
    <Text style={styles.title}>Perfil</Text>
        </View>
        <View style={styles.headerRightPlaceholder} />
      </View>
  <ScrollView contentContainerStyle={[styles.content, { paddingTop: 12 }]} showsVerticalScrollIndicator={false}>

        <View style={styles.avatarContainer}>
          <Image
            source={ avatarUri ? { uri: avatarUri } : (user?.avatar ? { uri: user.avatar } : dianeIcon) }
            style={styles.avatarImage}
          />
          <TouchableOpacity
            onPress={async () => {
              // open camera to take a new profile photo
              const permission = await ImagePicker.requestCameraPermissionsAsync();
              if (permission.status !== 'granted') {
                // permission denied
                console.log('Camera permission not granted');
                return;
              }
              const result = await ImagePicker.launchCameraAsync({
                allowsEditing: true,
                aspect: [1, 1],
                quality: 0.8,
              });
              if (!result.canceled) {
                // expo-image-picker v14+ returns an object with assets array
                const asset = (result as any).assets ? (result as any).assets[0] : result;
                const uri = asset.uri;
                // persist to shared store (preview)
                setAvatarUri && setAvatarUri(uri);
                // also update user avatar in store (local preview)
                try {
                  if (setUser) {
                    const current = (useAuthStore as any).getState().user;
                    if (current) {
                      await setUser({ ...current, avatar: uri });
                    }
                  }
                } catch (e) {
                  console.warn('Failed to update user avatar', e);
                }

                // Immediately upload the captured photo to backend so it's persisted in the DB
                (async () => {
                  try {
                    if (!token) return;
                    if (!uri || !uri.startsWith('file')) return;
                    const fd = new FormData();
                    const filename = uri.split('/').pop() || `avatar.jpg`;
                    const match = filename.match(/\.([a-zA-Z0-9]+)$/);
                    const type = match ? `image/${match[1]}` : 'image/jpeg';
                    // @ts-ignore
                    fd.append('file', { uri, name: filename, type });

                    const res = await axios.post(`${API}/users/me/avatar-upload`, fd, {
                      headers: {
                        Authorization: `Bearer ${token}`,
                        'Content-Type': 'multipart/form-data',
                      },
                    });
                    const returned = res.data && res.data.avatar_url;
                    if (returned) {
                      const absolute = makeAbsolute(returned);
                      if (setUser) {
                        const updated = { ...((useAuthStore as any).getState().user || {}), avatar: absolute } as any;
                        await setUser(updated);
                      }
                      setAvatarUri && setAvatarUri(absolute);
                    }
                  } catch (err) {
                    console.warn('Falha ao enviar avatar ao servidor (upload imediato)', err);
                  }
                })();
              }
            }}
            style={styles.avatarEditCircleTouch}
            accessibilityLabel="Editar foto"
          >
            <Image
              source={round2Icon}
              style={styles.avatarEditCircleImage}
            />
          </TouchableOpacity>
        </View>

        <View style={styles.formRow}>
          <Text style={styles.label}>Nome</Text>
          <TextInput value={name} onChangeText={setName} style={styles.input} placeholder="Diane Carolina" placeholderTextColor="rgb(136,136,143)" />
        </View>

        <View style={styles.formRow}>
          <Text style={styles.label}>Email</Text>
          <TextInput value={email} onChangeText={setEmail} style={styles.input} placeholder="dianecarolina@email.com" placeholderTextColor="rgb(136,136,143)" keyboardType="email-address" />
        </View>

        <TouchableOpacity style={styles.saveButton} onPress={async () => {
          // persist new name/email to store (local only; backend update not implemented)
          try {
            // 1) Upload avatar to backend if avatarUri points to a local file
            const currentUser = (useAuthStore as any).getState().user;
            if (avatarUri && avatarUri.startsWith('file')) {
              // build FormData
              const fd = new FormData();
              const uri = avatarUri;
              const filename = uri.split('/').pop() || `avatar.jpg`;
              const match = filename.match(/\.([a-zA-Z0-9]+)$/);
              const type = match ? `image/${match[1]}` : 'image/jpeg';
              // @ts-ignore
              fd.append('file', { uri, name: filename, type });

                    try {
                if (!token) throw new Error('Token ausente');
                // DEBUG: log API URL and token presence to help diagnose network issues
                console.log('Upload avatar ->', String(API) + '/users/me/avatar-upload', 'tokenPresent=', !!token);
                const res = await axios.post(`${API}/users/me/avatar-upload`, fd, {
                  headers: {
                    Authorization: `Bearer ${token}`,
                    'Content-Type': 'multipart/form-data',
                  },
                });
                const returned = res.data && res.data.avatar_url;
                if (returned) {
                  const absolute = makeAbsolute(returned);
                  // update store and avatarUri
                  if (setUser) {
                    const updated = { ...(currentUser || {}), avatar: absolute } as any;
                    await setUser(updated);
                  }
                  // update local avatarUri too
                  setAvatarUri && setAvatarUri(absolute);
                }
                } catch (err: any) {
                console.warn('Falha ao enviar avatar ao servidor', err);
                showToast({ title: MESSAGES.titles.connection, message: `Não foi possível enviar avatar.\nURL: ${String(API)}/users/me/avatar-upload\nErro: ${err?.message || String(err)}`, type: 'error' });
              }
            }

            // 2) Persist name/email to backend (if token available)
            try {
              if (token) {
                console.log('PATCH user ->', String(API) + '/users/me/', 'tokenPresent=', !!token);
                const patchRes = await axios.patch(`${API}/users/me/`, { name, email }, {
                  headers: { Authorization: `Bearer ${token}` },
                });
                const serverUser = patchRes.data;
                if (serverUser) {
                      // ensure avatar URL absolute
                      if (serverUser.avatar && typeof serverUser.avatar === 'string' && !serverUser.avatar.startsWith('http')) {
                        serverUser.avatar = makeAbsolute(serverUser.avatar);
                      } else if (!serverUser.avatar) {
                        // Defensive: if server didn't return avatar, keep current avatar to avoid wiping it
                        serverUser.avatar = (useAuthStore as any).getState().user?.avatar ?? null;
                      }
                      await setUser && await setUser(serverUser);
                } else {
                  // fallback to local update if server did not return user
                  const current = (useAuthStore as any).getState().user;
                  const updated = { ...(current || {}), name, email } as any;
                  await setUser && await setUser(updated);
                }
              } else {
                const current = (useAuthStore as any).getState().user;
                const updated = { ...(current || {}), name, email } as any;
                await setUser && await setUser(updated);
              }
            } catch (err: any) {
              console.warn('Falha ao atualizar nome/email no servidor, atualizando localmente', err);
              showToast({ title: MESSAGES.titles.connection, message: `Não foi possível atualizar usuário.\nURL: ${String(API)}/users/me/\nErro: ${err?.message || String(err)}`, type: 'error' });
              const current = (useAuthStore as any).getState().user;
              const updated = { ...(current || {}), name, email } as any;
              await setUser && await setUser(updated);
            }
          } catch (e) {
            console.warn('Falha ao atualizar usuário localmente', e);
          }
          navigation.goBack();
        }}>
          <Text style={styles.saveButtonText}>Salvar alterações</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'rgb(255,255,255)'
},
  content: {
    paddingHorizontal: 20,
    paddingBottom: 40
},
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    marginTop: 4,
    marginBottom: 12
},
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 100,
    alignItems: 'center',
    justifyContent: 'center'
},
  backIcon: {
    color: 'rgb(95,189,255)',
    fontSize: 22,
    fontWeight: '600'
},
  backImage: {
    width: 35,
    height: 35,
    resizeMode: 'contain'
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: 'rgb(74,80,85)',
    textAlign: 'center',
    fontFamily: 'Poppins'
  },
  headerTitleWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center'
  },
  headerRightPlaceholder: { width: 44, height: 44 },
  avatarContainer: {
    alignItems: 'center',
    marginVertical: 18
},
  avatarImage: {
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: 'rgb(217,217,217)'
},
  avatarEditCircle: {
    position: 'absolute',
    right: 90, bottom: 10,
    width: 44, height: 44,
    borderRadius: 22,
    backgroundColor: 'rgb(95,189,255)',
    justifyContent: 'center',
    alignItems: 'center'
},
  avatarEditIcon: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700'
},

  formRow: {
    width: '100%',
    maxWidth: 336,
    marginBottom: 20,
    alignSelf: 'center',
  },
  label: {
    fontSize: 14,
    fontWeight: '700',
    color: 'rgb(33,22,17)',
    marginBottom: 8,
    fontFamily: 'Inter',
  },
  input: {
    backgroundColor: 'rgb(236,249,254)',
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 16,
    fontSize: 14,
    color: 'rgb(74,80,85)',
  },

  avatarEditCircleTouch: {
    position: 'absolute',
    right: 90,
    bottom: 10,
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarEditCircleImage: {
    width: 44,
    height: 44,
    resizeMode: 'contain',
  },

  saveButton: {
    backgroundColor: 'rgb(255,176,70)',
    paddingVertical: 8,
    paddingHorizontal: 28,
    borderRadius: 32,
    alignItems: 'center',
    marginTop: 40,
    width: '86%',
    maxWidth: 200,
    alignSelf: 'center',
  },
  saveButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 16,
  },
});

export default EditProfileScreen;
