/**
 * NEXUS Fleet Management Platform
 *
 * Screen: Unified Sign In
 *
 * Provides Clerk authentication UI for all user roles (Manager, Driver, Admin).
 * Role-based navigation is handled by AppNavigator after authentication.
 *
 * Features:
 * - Clerk pre-built SignIn component
 * - NativeWind styling matching app theme
 * - Loading states
 * - Error handling with user-friendly messages
 *
 * @module screens/auth/SignInScreen
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  ActivityIndicator,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SignIn, useSignIn } from '@clerk/clerk-expo';
import {
  ArrowLeft,
  Truck,
  AlertCircle,
} from 'lucide-react-native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

// ============================================================================
// Types
// ============================================================================

type AuthStackParamList = {
  SignIn: undefined;
  SignUp: undefined;
};

interface SignInScreenProps {
  navigation: NativeStackNavigationProp<AuthStackParamList, 'SignIn'>;
}

// ============================================================================
// Main SignIn Screen Component
// ============================================================================

export default function SignInScreen({ navigation }: SignInScreenProps) {
  const { isLoaded, signIn, setActive } = useSignIn();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /**
   * Handle sign-in success
   */
  const handleSignInSuccess = async () => {
    try {
      setIsLoading(true);
      setError(null);

      if (!isLoaded) {
        return;
      }

      // Set the session as active
      // Note: Clerk's <SignIn> component handles the actual sign-in flow
      // This callback is triggered after successful sign-in
      await setActive({ session: signIn?.createdSessionId });

      // Navigation will be handled automatically by the
      // <SignedIn> component in App.tsx
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Sign-in failed';
      setError(errorMessage);
      Alert.alert('Sign-In Error', errorMessage, [{ text: 'OK' }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-slate-50" edges={['top']} testID="signin-screen">
      {/* Header */}
      <View className="px-4 py-4 flex-row items-center" testID="signin-header">
        <TouchableOpacity
          className="p-2 -ml-2 active:scale-95"
          onPress={() => navigation.goBack()}
          testID="back-button"
        >
          <ArrowLeft size={24} color="#0F172A" strokeWidth={2.5} />
        </TouchableOpacity>
        <Text className="text-slate-900 text-xl font-bold ml-2">
          Sign In
        </Text>
      </View>

      {/* Loading Overlay */}
      {isLoading && (
        <View
          className="absolute inset-0 bg-white/80 flex-1 justify-center items-center z-50"
          testID="signin-loading"
        >
          <ActivityIndicator size="large" color="#0EA5E9" testID="loading-spinner" />
          <Text className="text-slate-600 mt-4 font-medium" testID="loading-text">
            Signing in...
          </Text>
        </View>
      )}

      {/* Error Banner */}
      {error && (
        <View
          className="mx-4 mt-4 bg-danger/10 border border-danger/30 p-4 rounded-2xl flex-row items-start"
          testID="signin-error-banner"
        >
          <AlertCircle size={20} color="#EF4444" strokeWidth={2.5} />
          <View className="flex-1 ml-3">
            <Text className="text-danger font-bold text-sm mb-1">
              Sign-In Error
            </Text>
            <Text className="text-slate-700 text-xs" testID="error-message">
              {error}
            </Text>
          </View>
        </View>
      )}

      {/* Content */}
      <View className="flex-1 px-4 py-6" testID="signin-content">
        {/* Logo/Branding */}
        <View className="items-center mb-8">
          <View className="bg-primary p-4 rounded-2xl mb-4" testID="app-logo">
            <Truck size={40} color="white" strokeWidth={2.5} />
          </View>
          <Text className="text-slate-900 text-2xl font-bold mb-2" testID="app-title">
            NEXUS
          </Text>
          <Text className="text-slate-500 text-sm text-center">
            Fleet Management Platform
          </Text>
        </View>

        {/* Clerk SignIn Component */}
        <View
          className="bg-white rounded-3xl shadow-sm border border-slate-100 p-6"
          testID="clerk-signin-container"
        >
          <SignIn
            signUpUrl=""
            forceRedirectUrl={false}
            appearance={{
              elements: {
                rootBox: {
                  width: '100%',
                },
                card: {
                  boxShadow: 'none',
                  borderWidth: 0,
                  backgroundColor: 'transparent',
                },
                headerTitle: {
                  color: '#0F172A',
                  fontWeight: 'bold',
                  fontSize: 24,
                },
                headerSubtitle: {
                  color: '#64748B',
                  fontSize: 14,
                },
                socialButtonsBlockButton: {
                  borderWidth: 1,
                  borderColor: '#E2E8F0',
                  backgroundColor: 'white',
                },
                socialButtonsBlockButtonText: {
                  color: '#0F172A',
                  fontWeight: '500',
                },
                formButtonPrimary: {
                  backgroundColor: '#0EA5E9',
                  color: 'white',
                  fontWeight: 'bold',
                },
                formFieldLabel: {
                  color: '#334155',
                  fontWeight: '600',
                },
                formFieldInput: {
                  borderWidth: 1,
                  borderColor: '#E2E8F0',
                  backgroundColor: 'white',
                },
                footerActionLink: {
                  color: '#0EA5E9',
                  fontWeight: '600',
                },
                dividerLine: {
                  borderColor: '#E2E8F0',
                },
                dividerText: {
                  color: '#64748B',
                },
              },
            }}
          />
        </View>

        {/* Sign Up Link */}
        <View className="mt-6 items-center">
          <Text className="text-slate-500 text-sm">
            Don't have an account?
          </Text>
          <TouchableOpacity
            className="mt-2 active:scale-95"
            onPress={() => navigation.navigate('SignUp' as never)}
            testID="signup-link-button"
          >
            <Text className="text-primary font-bold text-base">
              Create Account
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}
