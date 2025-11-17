import React from 'react';
import { StyleSheet, Text, View, TouchableOpacity, Image, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StackScreenProps } from '@react-navigation/stack';
import { useAuthStore, AuthState } from '@/store/authStore';

// Ícones da navegação (usar os assets existentes)
const navCasaIcon = require('../../assets/images/Nav-casa.png');
const instrumentoIcon = require('../../assets/images/Instrumento.png');
const quizIcon = require('../../assets/images/Quiz.png');
const settingsSelectedIcon = require('../../assets/images/Settings selecionado.png');
const roundIcon = require('../../assets/images/Round.png');
const dianeIcon = require('../../assets/images/Diane Carolina.png');

type RootStackParamList = {
  Home: undefined;
  Instruments: undefined;
  Settings: undefined;
  Notifications: undefined;
  ChangePassword: undefined;
  CameraSearch: undefined;
  ResetPasswordStep2: undefined;
  DeactivateAccount: undefined;
  Quiz: undefined;
  EditProfile: undefined;
  History: undefined;
};

type SettingsScreenProps = StackScreenProps<RootStackParamList, 'Settings'>;

const SettingsScreen: React.FC<SettingsScreenProps> = ({ navigation }) => {
  const setToken = useAuthStore((s: AuthState) => s.setToken);
  const avatarUri = useAuthStore((s: AuthState) => s.avatarUri);
  const user = useAuthStore((s: any) => s.user);

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>Configurações</Text>

        <View style={styles.profileWrapper}>
              <Image source={ avatarUri ? { uri: avatarUri } : (user?.avatar ? { uri: user.avatar } : { uri: `https://ui-avatars.com/api/?name=${encodeURIComponent(user?.name ?? 'Usuário')}&background=E9D9FF&color=6B46C1&rounded=true` }) } style={styles.avatar} />
          <Text style={styles.profileName}>{user?.name ?? 'Usuário'}</Text>
          <Text style={styles.profileEmail}>{user?.email ?? ''}</Text>
          <TouchableOpacity style={styles.editProfileButton} onPress={() => navigation.navigate('EditProfile')}>
            <Text style={styles.editProfileText}>Editar perfil</Text>
            <Text style={styles.editProfileChevron}>›</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.sectionBlock}>
          <Text style={styles.sectionHeader}>Geral</Text>
          <TouchableOpacity style={styles.listItem} onPress={() => navigation.navigate('Notifications')}>
            <Text style={styles.listItemText}>Editar notificações</Text>
            <Text style={styles.listItemChevron}>›</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.listItem} onPress={() => navigation.navigate('History')}>
            <Text style={styles.listItemText}>Histórico</Text>
            <Text style={styles.listItemChevron}>›</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.sectionBlock}>
          <Text style={styles.sectionHeader}>Preferências</Text>
          <TouchableOpacity style={styles.listItem}>
            <Text style={styles.listItemText}>Áreas de interesse</Text>
            <Text style={styles.listItemChevron}>›</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.sectionBlock}>
          <Text style={styles.sectionHeader}>Segurança e privacidade</Text>
          <TouchableOpacity style={styles.listItem} onPress={() => navigation.navigate('ResetPasswordStep2')}>
            <Text style={styles.listItemText}>Mudar senha</Text>
            <Text style={styles.listItemChevron}>›</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.listItem, styles.dangerItem]} onPress={() => navigation.navigate('DeactivateAccount')}>
            <Text style={[styles.listItemText, { color: '#B00020' }]}>Desativar conta</Text>
            <Text style={[styles.listItemChevron, { color: '#B00020' }]}>›</Text>
          </TouchableOpacity>
        </View>

      </ScrollView>

      {/* Bottom Navigation (mantido igual ao app) */}
      <View style={styles.bottomNav}>
        <TouchableOpacity style={styles.navItem} onPress={() => navigation.navigate('Home')}>
          <Image source={navCasaIcon} style={styles.navIcon} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.navItem} onPress={() => navigation.navigate('Instruments')}>
          <Image source={instrumentoIcon} style={styles.navIcon} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.navItem} onPress={() => navigation.navigate('Quiz')}>
          <Image source={quizIcon} style={styles.navIcon} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.navItem}>
          <Image source={settingsSelectedIcon} style={styles.navIcon} />
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF'
},
  content: {
    paddingHorizontal: 20,
    paddingBottom: 20
},
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: 'rgb(74,80,85)',
    fontFamily: 'Poppins',
    textAlign: 'center',
    marginTop: 16,
    marginBottom: 16
},

  profileWrapper: {
    alignItems: 'center',
    marginBottom: 24
},
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#E9ECEF',
    marginBottom: 12
},
  profileName: {
    fontSize: 16,
    fontWeight: '600',
    color: 'rgb(34,34,34)',
    fontFamily: 'Poppins'
},
  profileEmail: {
    fontSize: 12,
    color: 'rgb(111,121,128)',
    marginBottom: 12
},
  editProfileButton: {
    backgroundColor: 'rgb(95,189,255)',
    paddingVertical: 8,
    paddingHorizontal: 18,
    borderRadius: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center'
},
  editProfileText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500'
},
  editProfileChevron: {
    color: '#fff',
    fontSize: 20,
    marginLeft: 8,
    fontWeight: '700'
  },

  sectionBlock: {
    marginBottom: 20
},
  sectionHeader: {
    fontSize: 18,
    fontWeight: '600',
    color: 'rgb(74,80,85)',
    marginBottom: 10
},
  listItem: {
    backgroundColor: 'rgb(245,250,253)',
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10
},
  listItemText: {
    fontSize: 14,
    color: 'rgb(74,80,85)'
},
  listItemChevron: {
    fontSize: 20,
    color: 'rgb(136,136,143)'
},
  dangerItem: {
    backgroundColor: 'rgb(255,240,240)'
},

  bottomNav: { flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgb(255,255,255)',
    paddingHorizontal: 24,
    borderTopColor: 'rgb(95,189,255)',
    gap: 46
},
  navItem: {
    padding: 8
},
  navIcon: {
    width: 40,
    height: 40,
    resizeMode: 'contain'
},
});

export default SettingsScreen;
