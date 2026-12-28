import React, { useMemo } from 'react';
import { countryOptions, type CountryCode } from '../utils/phone';

export const CountrySelect: React.FC<{ value?: CountryCode; onChange: (code: CountryCode) => void }> = ({ value, onChange }) => {
    const options = useMemo(() => countryOptions(), []);
    return (
        <select value={value ?? ''} onChange={e => onChange(e.target.value as CountryCode)} aria-label="Home country" className="w-full h-11 px-4 rounded-full glass-input text-base">
            <option value="" disabled>Choose a country</option>
            {options.map(o => <option key={o.code} value={o.code}>{o.label}</option>)}
        </select>
    );
};
