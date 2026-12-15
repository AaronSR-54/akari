'use client';

import { useState } from 'react';

export function usePlannedMovementDialog() {
  const [saving, setSaving] = useState(false);
  return { saving, setSaving };
}
