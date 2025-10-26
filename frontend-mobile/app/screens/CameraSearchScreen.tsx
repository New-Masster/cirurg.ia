import React, { useState, useRef, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  StatusBar as RNStatusBar,
  Dimensions,
  Alert,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StackScreenProps } from '@react-navigation/stack';
import { CameraView, CameraType, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { Feather } from '@expo/vector-icons';

const { width, height } = Dimensions.get('window');

type RootStackParamList = {
  Home: undefined;
  CameraSearch: undefined;
};

type CameraSearchScreenProps = StackScreenProps<RootStackParamList, 'CameraSearch'>;

const CameraSearchScreen: React.FC<CameraSearchScreenProps> = ({ navigation }) => {
  const [permission, requestPermission] = useCameraPermissions();
  const [facing, setFacing] = useState<CameraType>('back');
  const [flash, setFlash] = useState<'off' | 'on'>('off');
  const [imageUri, setImageUri] = useState<string | null>(null);
  const cameraRef = useRef<CameraView>(null);
  const [cameraReady, setCameraReady] = useState<boolean>(false);

  const takePicture = async () => {
    if (!cameraReady) {
      Alert.alert('Atenção', 'A câmera ainda não está pronta. Aguarde alguns instantes.');
      return;
    }

    if (cameraRef.current) {
      try {
        const photo = await cameraRef.current.takePictureAsync({
          quality: 0.8,
          base64: false,
        });
        if (photo) {
          setImageUri(photo.uri);
          console.log('Foto capturada:', photo.uri);
          // Aqui você pode processar a imagem ou enviar para API
        }
      } catch (error) {
        console.error('Erro ao capturar foto:', error);
        Alert.alert('Erro', 'Não foi possível capturar a foto');
      }
    }
  };

  const pickImageFromGallery = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      
      if (status !== 'granted') {
        Alert.alert(
          'Permissão necessária',
          'Precisamos de permissão para acessar sua galeria de fotos.'
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        setImageUri(result.assets[0].uri);
        console.log('Imagem selecionada:', result.assets[0].uri);
        // Aqui você pode processar a imagem ou enviar para API
      }
    } catch (error) {
      console.error('Erro ao selecionar imagem:', error);
      Alert.alert('Erro', 'Não foi possível selecionar a imagem');
    }
  };

  const retakePicture = () => {
    setImageUri(null);
  };

  const processImage = () => {
    if (imageUri) {
      // Aqui você implementará a lógica para enviar a imagem para a API de reconhecimento
      Alert.alert(
        'Imagem Processada',
        'A imagem será enviada para análise de instrumentos cirúrgicos.',
        [
          {
            text: 'OK',
            onPress: () => navigation.navigate('Home'),
          },
        ]
      );
    }
  };

  const toggleCameraFacing = () => {
    setFacing(current => (current === 'back' ? 'front' : 'back'));
  };

  const toggleFlash = () => {
    setFlash(current => (current === 'off' ? 'on' : 'off'));
  };

  useEffect(() => {
    // Se a permissão ainda não foi solicitada, faça a solicitação inicial
    if (permission && !permission.granted) {
      // Não forçamos aqui, deixamos o fluxo de UI solicitar quando o usuário clicar
    }
  }, [permission]);

  if (!permission) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centerContainer}>
          <Text style={styles.permissionText}>Solicitando permissão da câmera...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!permission.granted) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centerContainer}>
          <Text style={styles.permissionText}>
            Precisamos de permissão para usar a câmera
          </Text>
          <TouchableOpacity style={styles.permissionButton} onPress={requestPermission}>
            <Text style={styles.permissionButtonText}>Conceder Permissão</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
            <Text style={styles.backButtonText}>Voltar</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  if (imageUri) {
    return (
      <SafeAreaView style={styles.container}>
        <RNStatusBar barStyle="light-content" backgroundColor="rgb(30, 30, 30)" translucent={false} />
        
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backIconButton}>
            <Ionicons name="arrow-back" size={24} color="white" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Pesquisar por imagem</Text>
          <View style={styles.placeholder} />
        </View>

        {/* Preview da imagem capturada */}
        <View style={styles.imagePreviewContainer}>
          <Image source={{ uri: imageUri }} style={styles.imagePreview} />
        </View>

        {/* Botões de ação */}
        <View style={styles.actionButtonsContainer}>
          <TouchableOpacity style={styles.retakeButton} onPress={retakePicture}>
            <Text style={styles.retakeButtonText}>Tentar Novamente</Text>
          </TouchableOpacity>
          
          <TouchableOpacity style={styles.processButton} onPress={processImage}>
            <Text style={styles.processButtonText}>Analisar Imagem</Text>
          </TouchableOpacity>
        </View>

        {/* Home indicator */}
        <View style={styles.homeIndicator} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <RNStatusBar barStyle="light-content" backgroundColor="rgb(30, 30, 30)" translucent={false} />
      
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backIconButton}>
          <Ionicons name="arrow-back" size={24} color="white" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Pesquisar por imagem</Text>
        <View style={styles.placeholder} />
      </View>

      {/* Top action icons (centered under title) */}
      <View style={styles.topActionsContainer}>
        <TouchableOpacity style={styles.topActionButton} onPress={() => { /* toggle camera box? */ }}>
          <Ionicons name="camera-outline" size={20} color="white" />
        </TouchableOpacity>
        <TouchableOpacity style={styles.topActionButton} onPress={toggleFlash}>
          <Feather name={flash === 'off' ? 'zap' : 'zap'} size={20} color="white" />
        </TouchableOpacity>
      </View>

      {/* Camera View */}
      <View style={styles.cameraContainer}>
        <CameraView
          ref={cameraRef}
          style={styles.camera}
          facing={facing}
          flash={flash}
          onCameraReady={() => setCameraReady(true)}
        />
        
  {/* Overlay com controles */}
  <View style={styles.cameraOverlay}>
          {/* Botão de flash */}
          <TouchableOpacity
            style={styles.flashButton}
            onPress={toggleFlash}
          >
            <Ionicons 
              name={flash === 'off' ? "flash-off" : "flash"} 
              size={24} 
              color="white" 
            />
          </TouchableOpacity>

          {/* Botão de trocar câmera */}
          <TouchableOpacity
            style={styles.flipButton}
            onPress={toggleCameraFacing}
          >
            <MaterialIcons name="flip-camera-ios" size={24} color="white" />
          </TouchableOpacity>
        </View>

        {/* Central rounded-corner frame */}
        <View style={styles.centerFrameContainer} pointerEvents="none">
          <View style={[styles.corner, styles.topLeft]} />
          <View style={[styles.corner, styles.topRight]} />
          <View style={[styles.corner, styles.bottomLeft]} />
          <View style={[styles.corner, styles.bottomRight]} />
        </View>

        {/* Controles inferiores baseados no design */}
        <View style={styles.bottomControls}>
          {/* Botão de galeria */}
          <TouchableOpacity style={styles.galleryButton} onPress={pickImageFromGallery}>
            <Ionicons name="images" size={20} color="#2B2B2B" />
          </TouchableOpacity>

          {/* Botão de captura (grande e circular como no design) */}
          <View style={styles.captureButtonContainer}>
            <TouchableOpacity 
              style={[styles.captureButton, !cameraReady && { opacity: 0.6 }]} 
              onPress={takePicture}
              disabled={!cameraReady}
            >
              <View style={styles.captureOuterRing}>
                <View style={styles.captureInnerCircle}>
                  <Ionicons name="search" size={26} color="#4A5055" />
                </View>
              </View>
            </TouchableOpacity>
          </View>

          {/* Espaço para simetria */}
          <View style={styles.symmetrySpace} />
        </View>
      </View>

      {/* Home indicator */}
      <View style={styles.homeIndicator} />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'rgb(30, 30, 30)',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  permissionText: {
    fontSize: 16,
    color: 'white',
    textAlign: 'center',
    fontFamily: 'Poppins',
    marginBottom: 20,
  },
  permissionButton: {
    backgroundColor: 'rgb(95, 189, 255)',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
    marginBottom: 10,
  },
  permissionButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
    fontFamily: 'Poppins',
  },
  backButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
  },
  backButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
    fontFamily: 'Poppins',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: 'rgb(30, 30, 30)',
  },
  backIconButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: 'white',
    fontFamily: 'Poppins',
  },
  placeholder: {
    width: 40,
  },
  cameraContainer: {
    flex: 1,
    position: 'relative',
  },
  camera: {
    flex: 1,
  },
  cameraOverlay: {
    position: 'absolute',
    top: 20,
    left: 20,
    right: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  flashButton: {
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    borderRadius: 25,
    padding: 12,
  },
  flipButton: {
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    borderRadius: 25,
    padding: 12,
  },
  bottomControls: {
    position: 'absolute',
    bottom: 50,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  galleryButton: {
    backgroundColor: 'white',
    borderRadius: 24,
    padding: 12,
    width: 48,
    height: 48,
    justifyContent: 'center',
    alignItems: 'center',
  },
  captureButtonContainer: {
    padding: 23,
  },
  captureButton: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: 'transparent',
    justifyContent: 'center',
    alignItems: 'center',
  },
  captureOuterRing: {
    width: 88,
    height: 88,
    borderRadius: 44,
    borderWidth: 4,
    borderColor: 'white',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  captureInnerCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: 'white',
    justifyContent: 'center',
    alignItems: 'center',
  },
  symmetrySpace: {
    width: 48,
    height: 48,
  },
  topActionsContainer: {
    position: 'absolute',
    top: 70,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 16,
    zIndex: 10,
    alignItems: 'center',
  },
  topActionButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.12)',
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 8,
  },
  centerFrameContainer: {
    position: 'absolute',
    top: '30%',
    left: (width - 260) / 2,
    width: 260,
    height: 260,
    justifyContent: 'center',
    alignItems: 'center',
  },
  corner: {
    position: 'absolute',
    width: 56,
    height: 56,
    borderColor: 'rgba(255,255,255,0.6)',
  },
  topLeft: {
    top: 0,
    left: 0,
    borderTopWidth: 2,
    borderLeftWidth: 2,
    borderTopLeftRadius: 12,
  },
  topRight: {
    top: 0,
    right: 0,
    borderTopWidth: 2,
    borderRightWidth: 2,
    borderTopRightRadius: 12,
  },
  bottomLeft: {
    bottom: 0,
    left: 0,
    borderBottomWidth: 2,
    borderLeftWidth: 2,
    borderBottomLeftRadius: 12,
  },
  bottomRight: {
    bottom: 0,
    right: 0,
    borderBottomWidth: 2,
    borderRightWidth: 2,
    borderBottomRightRadius: 12,
  },
  homeIndicator: {
    width: 134,
    height: 4,
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderRadius: 100,
    alignSelf: 'center',
    marginBottom: 8,
  },
  // Estilos para preview da imagem
  imagePreviewContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  imagePreview: {
    width: width - 40,
    height: height * 0.6,
    borderRadius: 12,
    resizeMode: 'cover',
  },
  actionButtonsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingHorizontal: 40,
    paddingVertical: 30,
    gap: 20,
  },
  retakeButton: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  retakeButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
    fontFamily: 'Poppins',
  },
  processButton: {
    flex: 1,
    backgroundColor: 'rgb(95, 189, 255)',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  processButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
    fontFamily: 'Poppins',
  },
});

export default CameraSearchScreen;