/**
 * NEXUS - POD Photo Upload Service
 *
 * Handles the secure upload flow for POD photos using Convex storage.
 * This service:
 * 1. Generates a signed upload URL from Convex
 * 2. Uploads the photo to the signed URL
 * 3. Returns the storage ID for use in submitPOD mutation
 *
 * @module services/podUpload
 */

import { useMutation, usePreloadedQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import * as FileSystem from "expo-file-system";
import { Platform } from "react-native";

/**
 * Result type for POD photo upload
 */
export interface PODUploadResult {
  /** The storage ID to use in submitPOD mutation */
  storageId: string;
  /** The signed upload URL (for reference/debugging) */
  uploadUrl: string;
  /** When the upload URL expires */
  expiresAt: number;
}

/**
 * Error thrown when upload fails
 */
export class PODUploadError extends Error {
  constructor(
    message: string,
    public code: "UPLOAD_FAILED" | "GENRATE_URL_FAILED" | "INVALID_RESPONSE" | "NETWORK_ERROR"
  ) {
    super(message);
    this.name = "PODUploadError";
  }
}

/**
 * Upload a photo to Convex storage and return the storage ID
 *
 * This function handles the complete upload flow:
 * 1. Request a signed upload URL from Convex
 * 2. Convert the photo URI to a blob/base64
 * 3. Upload to the signed URL
 * 4. Extract and return the storage ID
 *
 * @param photoUri - The local URI of the captured photo
 * @param generateUploadUrl - Function to call the generatePodUploadUrl mutation
 * @returns The storage ID and upload metadata
 *
 * @example
 * ```tsx
 * const generateUploadUrl = useMutation(api.shipments.mutations.generatePodUploadUrl);
 *
 * const result = await uploadPODPhoto(photoUri, generateUploadUrl);
 * const { storageId } = result;
 *
 * // Now submit POD with storageId
 * await submitPOD({ shipmentId, storageId, ... });
 * ```
 */
export async function uploadPODPhoto(
  photoUri: string,
  generateUploadUrl: ReturnType<typeof useMutation<typeof api.shipments.mutations.generatePodUploadUrl>>
): Promise<PODUploadResult> {
  try {
    // Step 1: Generate signed upload URL
    const { uploadUrl, expiresAt } = await generateUploadUrl();

    // Step 2: Prepare the photo for upload
    const photoData = await preparePhotoForUpload(photoUri);

    // Step 3: Upload to Convex storage
    const storageId = await uploadToConvexStorage(uploadUrl, photoData);

    return {
      storageId,
      uploadUrl,
      expiresAt,
    };
  } catch (error) {
    if (error instanceof PODUploadError) {
      throw error;
    }
    throw new PODUploadError(
      error instanceof Error ? error.message : "Unknown upload error",
      "NETWORK_ERROR"
    );
  }
}

/**
 * Prepare photo for upload by converting URI to uploadable data
 *
 * On React Native, we need to read the file and convert it to a format
 * that can be sent via fetch.
 *
 * @param uri - The local photo URI
 * @returns Object with data and MIME type
 */
async function preparePhotoForUpload(uri: string): Promise<{ data: string | Blob; mimeType: string }> {
  try {
    // Check if this is a local file URI or a content URI
    const isLocalFile = uri.startsWith("file://");

    if (Platform.OS === "web") {
      // Web: Use fetch to get blob
      const response = await fetch(uri);
      const blob = await response.blob();
      return {
        data: blob,
        mimeType: blob.type || "image/jpeg",
      };
    }

    // React Native: Read file as base64
    // Expo FileSystem handles both local and content URIs
    const base64 = await FileSystem.readAsStringAsync(uri, {
      encoding: FileSystem.EncodingType.Base64,
    });

    return {
      data: base64,
      mimeType: "image/jpeg",
    };
  } catch (error) {
    throw new PODUploadError(
      `Failed to prepare photo: ${error instanceof Error ? error.message : "Unknown error"}`,
      "INVALID_RESPONSE"
    );
  }
}

/**
 * Upload photo data to Convex storage via signed URL
 *
 * @param uploadUrl - The signed upload URL from Convex
 * @param photoData - The prepared photo data
 * @returns The storage ID returned by Convex
 */
async function uploadToConvexStorage(
  uploadUrl: string,
  photoData: { data: string | Blob; mimeType: string }
): Promise<string> {
  try {
    // Prepare the request body
    let body: Blob | string;

    if (typeof photoData.data === "string") {
      // Convert base64 to blob for React Native
      body = base64ToBlob(photoData.data, photoData.mimeType);
    } else {
      body = photoData.data;
    }

    // Upload via PUT request to the signed URL
    const response = await fetch(uploadUrl, {
      method: "PUT",
      headers: {
        "Content-Type": photoData.mimeType,
      },
      body,
    });

    if (!response.ok) {
      throw new Error(`Upload failed with status ${response.status}`);
    }

    // Extract storage ID from response
    // Convex returns the storage ID in the response body
    const responseData = await response.json();

    if (!responseData || !responseData.storageId) {
      throw new Error("Invalid response: missing storageId");
    }

    return responseData.storageId;
  } catch (error) {
    if (error instanceof Error && error.message.includes("Upload failed")) {
      throw error;
    }
    throw new PODUploadError(
      `Failed to upload to storage: ${error instanceof Error ? error.message : "Unknown error"}`,
      "UPLOAD_FAILED"
    );
  }
}

/**
 * Convert base64 string to Blob
 *
 * @param base64 - The base64 encoded string
 * @param mimeType - The MIME type of the image
 * @returns A Blob object
 */
function base64ToBlob(base64: string, mimeType: string): Blob {
  // Decode base64
  const byteString = atob(base64);
  const arrayBuffer = new ArrayBuffer(byteString.length);
  const uint8Array = new Uint8Array(arrayBuffer);

  for (let i = 0; i < byteString.length; i++) {
    uint8Array[i] = byteString.charCodeAt(i);
  }

  return new Blob([arrayBuffer], { type: mimeType });
}

/**
 * Hook for POD photo upload
 *
 * Provides a convenient hook-based API for uploading POD photos.
 *
 * @example
 * ```tsx
 * function DeliveryPODScreen() {
 *   const { uploadPhoto, isUploading } = usePODUpload();
 *
 *   const handlePODSubmit = async (photoUri: string) => {
 *     try {
 *       const { storageId } = await uploadPhoto(photoUri);
 *       // Use storageId in submitPOD mutation
 *     } catch (error) {
 *       // Handle error
 *     }
 *   };
 * }
 * ```
 */
export function usePODUpload(shipmentId: string) {
  const generateUploadUrl = useMutation(api.shipments.mutations.generatePodUploadUrl);
  const [isUploading, setIsUploading] = React.useState(false);
  const [error, setError] = React.useState<Error | null>(null);

  const uploadPhoto = async (photoUri: string): Promise<PODUploadResult> => {
    setIsUploading(true);
    setError(null);

    try {
      const result = await uploadPODPhoto(photoUri, {
        generateUploadUrl: async () => {
          // Call the mutation with the shipment ID
          return await generateUploadUrl({ shipmentId });
        },
      });
      return result;
    } catch (err) {
      const uploadError =
        err instanceof Error ? err : new Error("Unknown upload error");
      setError(uploadError);
      throw uploadError;
    } finally {
      setIsUploading(false);
    }
  };

  return {
    uploadPhoto,
    isUploading,
    error,
  };
}

// Import React for the hook
import React from "react";
