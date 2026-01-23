/**
 * NEXUS Fleet Management Platform
 *
 * Screen: Unified Sign Up
 *
 * Provides Clerk registration UI for new users of all roles.
 * Role-based navigation is handled by AppNavigator after authentication.
 *
 * Features:
 * - Clerk pre-built SignUp component
 * - NativeWind styling matching app theme
 * - Loading states
 * - Error handling with user-friendly messages
 *
 * @module screens/auth/SignUpScreen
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
import { SignUp, useSignUp } from '@clerk/clerk-expo';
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

interface SignUpScreenProps {
  navigation: NativeStackNavigationProp<AuthStackParamList, 'SignUp'>;
}

// ============================================================================
// Main SignUp Screen Component
// ============================================================================

export default function SignUpScreen({ navigation }: SignUpScreenProps) {
  const { isLoaded, signUp, setActive } = useSignUp();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /**
   * Handle sign-up success
   */
  const handleSignUpSuccess = async () => {
    try {
      setIsLoading(true);
      setError(null);

      if (!isLoaded) {
        return;
      }

      // Set the session as active
      // Note: Clerk's <SignUp> component handles the actual sign-up flow
      // This callback is triggered after successful sign-up
      await setActive({ session: signUp?.createdSessionId });

      // Navigation will be handled automatically by the
      // <SignedIn> component in App.tsx
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Sign-up failed';
      setError(errorMessage);
      Alert.alert('Sign-Up Error', errorMessage, [{ text: 'OK' }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-slate-50" edges={['top']} testID="signup-screen">
      {/* Header */}
      <View className="px-4 py-4 flex-row items-center" testID="signup-header">
        <TouchableOpacity
          className="p-2 -ml-2 active:scale-95"
          onPress={() => navigation.goBack()}
          testID="back-button"
        >
          <ArrowLeft size={24} color="#0F172A" strokeWidth={2.5} />
        </TouchableOpacity>
        <Text className="text-slate-900 text-xl font-bold ml-2">
          Create Account
        </Text>
      </View>

      {/* Loading Overlay */}
      {isLoading && (
        <View
          className="absolute inset-0 bg-white/80 flex-1 justify-center items-center z-50"
          testID="signup-loading"
        >
          <ActivityIndicator size="large" color="#0EA5E9" testID="loading-spinner" />
          <Text className="text-slate-600 mt-4 font-medium" testID="loading-text">
            Creating account...
          </Text>
        </View>
      )}

      {/* Error Banner */}
      {error && (
        <View
          className="mx-4 mt-4 bg-danger/10 border border-danger/30 p-4 rounded-2xl flex-row items-start"
          testID="signup-error-banner"
        >
          <AlertCircle size={20} color="#EF4444" strokeWidth={2.5} />
          <View className="flex-1 ml-3">
            <Text className="text-danger font-bold text-sm mb-1">
              Sign-Up Error
            </Text>
            <Text className="text-slate-700 text-xs" testID="error-message">
              {error}
            </Text>
          </View>
        </View>
      )}

      {/* Content */}
      <View className="flex-1 px-4 py-6" testID="signup-content">
        {/* Logo/Branding */}
        <View className="items-center mb-8">
          <View className="bg-primary p-4 rounded-2xl mb-4" testID="app-logo">
            <Truck size={40} color="white" strokeWidth={2.5} />
          </View>
          <Text className="text-slate-900 text-2xl font-bold mb-2" testID="app-title">
            Join NEXUS
          </Text>
          <Text className="text-slate-500 text-sm text-center">
            Start managing your fleet today
          </Text>
        </View>

        {/* Clerk SignUp Component */}
        <View
          className="bg-white rounded-3xl shadow-sm border border-slate-100 p-6"
          testID="clerk-signup-container"
        >
          <SignUp
            signInUrl=""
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

        {/* Sign In Link */}
        <View className="mt-6 items-center">
          <Text className="text-slate-500 text-sm">
            Already have an account?
          </Text>
          <TouchableOpacity
            className="mt-2 active:scale-95"
            onPress={() => navigation.navigate('SignIn' as never)}
            testID="signin-link-button"
          >
            <Text className="text-primary font-bold text-base">
              Sign In
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}
