import React from 'react';
import { StyleSheet, Text, View, TextInput, TouchableOpacity, ScrollView, Image } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StackScreenProps } from '@react-navigation/stack';
import { Feather } from '@expo/vector-icons';

const returnIcon = require('../../assets/images/Return.png');

type RootStackParamList = {
  ResetPasswordStep2: undefined;
};

type Props = StackScreenProps<RootStackParamList, 'ResetPasswordStep2'>;

const ResetPasswordStep2Screen: React.FC<Props> = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const headerTop = Math.max(8, insets.top + 6);
  const [current, setCurrent] = React.useState('');
  const [nova, setNova] = React.useState('');
  const [confirm, setConfirm] = React.useState('');
  const [showCurrent, setShowCurrent] = React.useState(false);
  const [showNova, setShowNova] = React.useState(false);
  const [showConfirm, setShowConfirm] = React.useState(false);

  return (
    <SafeAreaView style={styles.container}>
      <View style={[styles.headerRow, { paddingTop: headerTop, paddingHorizontal: 20, minHeight: headerTop + 44 }]}> 
        <TouchableOpacity accessibilityLabel="Voltar" style={[styles.backButton, { position: 'absolute', left: 20, top: headerTop }]} onPress={() => navigation.goBack()}>
          <Image source={returnIcon} style={styles.backImage} />
        </TouchableOpacity>
          <View style={[styles.headerTitleWrap, { height: 44, top: headerTop }]} pointerEvents="none">
            <Text style={styles.title}>Senha</Text>
          </View>
        <View style={styles.headerRightPlaceholder} />
      </View>
  <ScrollView contentContainerStyle={[styles.content, { paddingTop: 12 }]} showsVerticalScrollIndicator={false}>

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
    paddingBottom: 40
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
  title: {
    fontSize: 20,
    fontWeight: '600',
    color: 'rgb(74,80,85)',
    textAlign: 'center'
  },
  headerRightPlaceholder: { width: 44, height: 44 },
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
