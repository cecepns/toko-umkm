import Select from 'react-select';

const customStyles = {
  control: (base, state) => ({
    ...base,
    minHeight: '40px',
    borderRadius: '0.75rem',
    borderColor: state.isFocused ? '#16a34a' : '#e2e8f0',
    boxShadow: state.isFocused ? '0 0 0 2px rgba(22, 163, 74, 0.18)' : 'none',
    backgroundColor: state.isDisabled ? '#f8fafc' : '#ffffff',
    fontSize: '0.875rem',
    '&:hover': {
      borderColor: state.isFocused ? '#16a34a' : '#cbd5e1',
    },
  }),
  option: (base, state) => ({
    ...base,
    fontSize: '0.875rem',
    backgroundColor: state.isSelected
      ? '#15803d'
      : state.isFocused
      ? '#f0fdf4'
      : '#ffffff',
    color: state.isSelected ? '#ffffff' : '#1e293b',
    cursor: 'pointer',
    '&:active': {
      backgroundColor: '#166534',
    },
  }),
  menu: (base) => ({
    ...base,
    borderRadius: '0.75rem',
    overflow: 'hidden',
    boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)',
    border: '1px solid #e2e8f0',
    zIndex: 50,
  }),
  menuPortal: (base) => ({
    ...base,
    zIndex: 9999,
  }),
  placeholder: (base) => ({
    ...base,
    color: '#94a3b8',
  }),
  singleValue: (base) => ({
    ...base,
    color: '#1e293b',
    fontWeight: 500,
  }),
};

export default function SelectInput({
  options = [],
  value,
  onChange,
  placeholder = 'Pilih...',
  isClearable = false,
  isSearchable = true,
  isDisabled = false,
  className = '',
  menuPlacement = 'auto',
}) {
  const selectedOption =
    options.find((opt) => String(opt.value) === String(value)) || null;

  return (
    <Select
      className={className}
      options={options}
      value={selectedOption}
      onChange={(opt) => onChange(opt ? opt.value : '')}
      placeholder={placeholder}
      isClearable={isClearable}
      isSearchable={isSearchable}
      isDisabled={isDisabled}
      styles={customStyles}
      menuPlacement={menuPlacement}
      menuPortalTarget={typeof document !== 'undefined' ? document.body : null}
      noOptionsMessage={() => 'Tidak ada pilihan'}
    />
  );
}
