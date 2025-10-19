import React from 'react';
import { StyleSheet, Text, View, TextInput, TouchableOpacity, ScrollView, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StackScreenProps } from '@react-navigation/stack';
import { Feather } from '@expo/vector-icons';

const returnIcon = require('../../assets/images/Return.png');

type RootStackParamList = {
  ResetPasswordStep2: undefined;
};

type Props = StackScreenProps<RootStackParamList, 'ResetPasswordStep2'>;

const ResetPasswordStep2Screen: React.FC<Props> = ({ navigation }) => {
  const [current, setCurrent] = React.useState('');
  const [nova, setNova] = React.useState('');
  const [confirm, setConfirm] = React.useState('');
  const [showCurrent, setShowCurrent] = React.useState(false);
  const [showNova, setShowNova] = React.useState(false);
  const [showConfirm, setShowConfirm] = React.useState(false);

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.topRow}>
          <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
            <Image source={returnIcon} style={styles.backIcon} />
          </TouchableOpacity>
          <Text style={styles.title}>Senha</Text>
        </View>

        <View style={styles.frame}>
          <Text style={styles.header}>Mudar senha</Text>

          <View style={styles.inputBlock}>
            <Text style={styles.label}>Senha atual</Text>
            <View style={styles.inputRow}>
              <Feather name="lock" size={20} color="rgb(136,136,143)" style={{ marginRight: 8 }} />
              <TextInput
                value={current}
                onChangeText={setCurrent}
                secureTextEntry={!showCurrent}
                placeholder="********"
                placeholderTextColor="rgba(34,34,34,0.25)"
                style={styles.input}
              />
              <TouchableOpacity onPress={() => setShowCurrent(!showCurrent)} style={styles.eyeButton}>
                <Feather name={showCurrent ? 'eye' : 'eye-off'} size={20} color="rgb(136,136,143)" />
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.inputBlock}>
            <Text style={styles.label}>Nova senha</Text>
            <View style={styles.inputRow}>
              <Feather name="lock" size={20} color="rgb(136,136,143)" style={{ marginRight: 8 }} />
              <TextInput
                value={nova}
                onChangeText={setNova}
                secureTextEntry={!showNova}
                placeholder="********"
                placeholderTextColor="rgba(34,34,34,0.25)"
                style={styles.input}
              />
              <TouchableOpacity onPress={() => setShowNova(!showNova)} style={styles.eyeButton}>
                <Feather name={showNova ? 'eye' : 'eye-off'} size={20} color="rgb(136,136,143)" />
              </TouchableOpacity>
            </View>
            <Text style={styles.hint}><Text style={{color: 'rgb(95,189,255)'}}>*</Text> Use no mínimo 8 caracteres com letras, números e símbolos.</Text>
          </View>

          <View style={styles.inputBlock}>
            <Text style={styles.label}>Confirmar senha</Text>
            <View style={styles.inputRow}>
              <Feather name="lock" size={20} color="rgb(136,136,143)" style={{ marginRight: 8 }} />
              <TextInput
                value={confirm}
                onChangeText={setConfirm}
                secureTextEntry={!showConfirm}
                placeholder="********"
                placeholderTextColor="rgba(34,34,34,0.25)"
                style={styles.input}
              />
              <TouchableOpacity onPress={() => setShowConfirm(!showConfirm)} style={styles.eyeButton}>
                <Feather name={showConfirm ? 'eye' : 'eye-off'} size={20} color="rgb(136,136,143)" />
              </TouchableOpacity>
            </View>
          </View>

        </View>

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
    paddingBottom: 20,
    paddingTop: 35
},
  topRow: {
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
    width: 36,
    height: 36,
    resizeMode: 'contain'
},
  title: {
    flex: 1,
    fontSize: 20,
    fontWeight: '600',
    color: 'rgb(74,80,85)',
    textAlign: 'center',
    marginLeft: -20
},
  frame: {
    width: '100%',
    maxWidth: 336,
    alignSelf: 'center',
    marginTop: 8
},
  header: {
    fontSize: 18,
    fontWeight: '600',
    color: 'rgb(74,80,85)',
    marginBottom: 16
},
  inputBlock: {
    marginBottom: 24
},
  label: {
    fontSize: 16,
    fontFamily: 'Inter',
    color: 'rgb(33,22,17)',
    marginBottom: 8
},
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center', borderWidth: 1,
    borderColor: 'rgb(196,196,196)',
    borderRadius: 12, paddingHorizontal: 12,
    backgroundColor: '#fff', height: 56
},
  icon: {
    fontSize: 18,
    marginRight: 8,
    color: 'rgb(136,136,143)'
},
  input: {
    flex: 1,
    paddingVertical: 12,
    fontSize: 16,
    color: 'rgb(33,22,17)'
},
  eyeButton: {
    paddingLeft: 8
},
  hint: {
    color: 'rgb(95,189,255)',
    marginTop: 8, fontSize: 14
},
});

export default ResetPasswordStep2Screen;
