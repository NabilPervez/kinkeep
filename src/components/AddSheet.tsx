import React from 'react';
import { AddPeopleActions } from './AddPeopleActions';
import { Sheet } from './Sheet';

/** Bottom sheet behind the "Add" button. */
export const AddSheet: React.FC<{ onClose: () => void }> = ({ onClose }) => (
    <Sheet title="Add people" onClose={onClose}><AddPeopleActions /></Sheet>
);
