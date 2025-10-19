import React from 'react';
import { StyleSheet, Text, View, TouchableOpacity, Switch, ScrollView, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StackScreenProps } from '@react-navigation/stack';

type RootStackParamList = {
  Notifications: undefined;
  Home: undefined;
  Instrumento: undefined;
};

type NotificationsProps = StackScreenProps<RootStackParamList, 'Notifications'>;

const NotificationsScreen: React.FC<NotificationsProps> = ({ navigation }) => {
  const [daily, setDaily] = React.useState(true);
  const [weekly, setWeekly] = React.useState(false);
  const [monthly, setMonthly] = React.useState(false);
  const [appNotif, setAppNotif] = React.useState(true);
  const [emailNotif, setEmailNotif] = React.useState(false);

  const returnIcon = require('../../assets/images/Return.png');

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
            <Image source={returnIcon} style={styles.backIcon} />
          </TouchableOpacity>
          <Text style={styles.title}>Notificações</Text>
        </View>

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
    paddingBottom: 20 
},
  title: {
    flex: 1,
    fontSize: 20,
    fontWeight: '600',
    color: 'rgb(74,80,85)',
    marginTop: 16,
    marginBottom: 12,
    textAlign: 'center',
    marginLeft: -20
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
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12
},
  backButton: {
    padding: 8,
    marginRight: 8,
    borderRadius: 20
},
  backIcon: {
    width: 35,
    height: 35,
    resizeMode: 'contain'
},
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
