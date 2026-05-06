/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Timestamp } from 'firebase/firestore';

export interface User {
  username: string;
  password?: string; // Only used for login
  createdAt: Timestamp;
}

export interface Post {
  id?: string;
  title: string;
  content: string;
  creatorId: string;
  creatorName: string;
  createdAt: Timestamp;
}

export interface Comment {
  id?: string;
  postId: string;
  content: string;
  creatorId: string;
  creatorName: string;
  createdAt: Timestamp;
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  }
}
