import React from 'react';
import { StyleSheet, Text, View, TouchableOpacity, Switch, ScrollView, Image } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StackScreenProps } from '@react-navigation/stack';

type RootStackParamList = {
  Notifications: undefined;
  Home: undefined;
  Instruments: undefined;
};

type NotificationsProps = StackScreenProps<RootStackParamList, 'Notifications'>;

const NotificationsScreen: React.FC<NotificationsProps> = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const headerTop = Math.max(8, insets.top + 6);
  const [daily, setDaily] = React.useState(true);
  const [weekly, setWeekly] = React.useState(false);
  const [monthly, setMonthly] = React.useState(false);
  const [appNotif, setAppNotif] = React.useState(true);
  const [emailNotif, setEmailNotif] = React.useState(false);

  const returnIcon = require('../../assets/images/Return.png');

  return (
    <SafeAreaView style={styles.container}>
      <View style={[styles.headerRow, { paddingTop: headerTop, paddingHorizontal: 20, minHeight: headerTop + 44 }]}>
        <TouchableOpacity accessibilityLabel="Voltar" style={[styles.backButton, { position: 'absolute', left: 20, top: headerTop }]} onPress={() => navigation.goBack()}>
          <Image source={returnIcon} style={styles.backImage} />
        </TouchableOpacity>
        <View style={[styles.headerTitleWrap, { height: 44, top: headerTop }]} pointerEvents="none">
          <Text style={styles.title}>Notificações</Text>
        </View>
        <View style={styles.headerRightPlaceholder} />
      </View>
  <ScrollView contentContainerStyle={[styles.content, { paddingTop: 12 }]}> 

        <View style={styles.section}>
          <Text style={styles.sectionHeader}>Frequência de notificações</Text>
          <View style={styles.row}>
            <Text style={styles.rowLabel}>Diária</Text>
            <Switch
              value={daily}
              onValueChange={setDaily}
              trackColor={{ false: '#D9EAF4', true: 'rgb(95,189,255)' }}
              thumbColor={'#FFFFFF'}
              ios_backgroundColor="#D9EAF4"
              style={styles.toggle}
            />
          </View>
          <View style={styles.row}>
            <Text style={styles.rowLabel}>Semanal</Text>
            <Switch
              value={weekly}
              onValueChange={setWeekly}
              trackColor={{ false: '#D9EAF4', true: 'rgb(95,189,255)' }}
              thumbColor={'#FFFFFF'}
              ios_backgroundColor="#D9EAF4"
              style={styles.toggle}
            />
          </View>
          <View style={styles.row}>
            <Text style={styles.rowLabel}>Mensal</Text>
            <Switch
              value={monthly}
              onValueChange={setMonthly}
              trackColor={{ false: '#D9EAF4', true: 'rgb(95,189,255)' }}
              thumbColor={'#FFFFFF'}
              ios_backgroundColor="#D9EAF4"
              style={styles.toggle}
            />
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionHeader}>Tipo de notificação</Text>
          <TouchableOpacity style={styles.checkboxRow} onPress={() => setAppNotif(!appNotif)}>
            <View style={[styles.checkbox, appNotif && styles.checkboxChecked]}>
              {appNotif ? <Text style={styles.checkMark}>✔</Text> : null}
            </View>
            <Text style={styles.checkboxLabel}>Notificação do app</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.checkboxRow} onPress={() => setEmailNotif(!emailNotif)}>
            <View style={[styles.checkbox, emailNotif && styles.checkboxChecked]}>
              {emailNotif ? <Text style={styles.checkMark}>✔</Text> : null}
            </View>
            <Text style={styles.checkboxLabel}>Notificação por e-mail</Text>
          </TouchableOpacity>
        </View>

      </ScrollView>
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
    paddingBottom: 40 
},
  title: {
    fontSize: 20,
    fontWeight: '600',
    color: 'rgb(74,80,85)',
    textAlign: 'center',
  },
  section: {
    marginBottom: 20
},
  sectionHeader: {
    fontSize: 18,
    fontWeight: '600',
    color: 'rgb(74,80,85)',
    marginBottom: 8
},
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 5,
    backgroundColor: 'rgb(245,250,253)',
    borderRadius: 12, paddingHorizontal: 12,
    marginBottom: 8
},
  rowLabel: {
    fontSize: 14,
    color: 'rgb(74,80,85)'
},
  header: {
    /* legacy header - replaced by headerRow */
    display: 'none'
},
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    marginTop: 4,
    marginBottom: 12,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 100,
    justifyContent: 'center',
    alignItems: 'center',
  },
  backImage: {
    width: 35,
    height: 35,
    resizeMode: 'contain'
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
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    marginBottom: 8
},
  checkbox: {
    width: 28,
    height: 28,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: 'rgb(95,189,255)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    backgroundColor: '#fff'
},
  checkboxChecked: {
    backgroundColor: 'rgb(95,189,255)'
},
  checkMark: {
    color: '#fff',
    fontSize: 14, fontWeight: '700'
},
  checkboxLabel: {
    fontSize: 14, color: 'rgb(74,80,85)' 

},
  toggle: {
    transform: [{ scale: 1.05 }]
},
});

export default NotificationsScreen;
