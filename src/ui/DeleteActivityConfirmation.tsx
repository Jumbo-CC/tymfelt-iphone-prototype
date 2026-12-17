import React, {useRef, useState} from 'react';
import {Button, ErrorText, T, styles} from './components';

export default function DeleteActivityConfirmation({name, description, onCancel, onDelete}: {
  name: string;
  description: string;
  onCancel: () => void;
  onDelete: () => Promise<void>;
}) {
  const pending = useRef(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');

  async function confirm() {
    if (pending.current) return;
    pending.current = true;
    setDeleting(true);
    setError('');
    try {
      await onDelete();
    } catch (error) {
      setError((error as Error).message);
    } finally {
      pending.current = false;
      setDeleting(false);
    }
  }

  return <>
    <T accessibilityRole="header" style={styles.title}>Delete activity?</T>
    <T>{'“' + name + '” will be removed. ' + description}</T>
    <Button title="Keep activity" disabled={deleting} onPress={onCancel}/>
    <Button secondary danger title={deleting ? 'Deleting…' : 'Confirm delete'} disabled={deleting} onPress={confirm}/>
    <ErrorText message={error}/>
  </>;
}
