import React from 'react';
import { MessageDialog, Icons } from '@yometel/dpp-admin';

// Every message and confirmation: an icon in a soft circle, a short title,
// one or two sentences, the buttons centred under it.
export const Confirm = () => (
  <MessageDialog open onClose={() => {}} icon={Icons.DeleteOutline}
    title="Remove this product?"
    message={'Its passport and codes stop working.\nThis cannot be undone.'}
    actions={[{ label: 'Cancel', onClick: () => {} }, { label: 'Remove', onClick: () => {}, primary: true, danger: true }]} />
);

// A plain message with one OK.
export const Info = () => (
  <MessageDialog open onClose={() => {}} title="Codes created"
    message="120 QR codes are ready. You can print them from this page." />
);
