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
    cursor: 'pointer',
    '&:hover': {
      borderColor: state.isFocused ? '#16a34a' : '#cbd5e1',
    },
  }),
  menu: (base) => ({
    ...base,
    borderRadius: '0.75rem',
    overflow: 'hidden',
    border: '1px solid #e2e8f0',
    boxShadow: '0 10px 25px -5px rgba(15, 23, 42, 0.1)',
    zIndex: 60,
  }),
  menuPortal: (base) => ({
    ...base,
    zIndex: 9999,
  }),
  option: (base, state) => ({
    ...base,
    fontSize: '0.875rem',
    padding: '8px 12px',
    cursor: 'pointer',
    backgroundColor: state.isSelected
      ? '#15803d'
      : state.isFocused
      ? '#f0fdf4'
      : '#ffffff',
    color: state.isSelected ? '#ffffff' : '#1e293b',
    '&:active': {
      backgroundColor: '#166534',
      color: '#ffffff',
    },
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

export default function AppSelect({
  options = [],
  value = null,
  onChange,
  placeholder = 'Pilih...',
  isClearable = false,
  isSearchable = true,
  isDisabled = false,
  isLoading = false,
  className = '',
  menuPortalTarget = typeof document !== 'undefined' ? document.body : null,
}) {
  return (
    <Select
      className={className}
      options={options}
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      isClearable={isClearable}
      isSearchable={isSearchable}
      isDisabled={isDisabled}
      isLoading={isLoading}
      styles={customStyles}
      menuPortalTarget={menuPortalTarget}
      menuPosition="fixed"
      noOptionsMessage={() => 'Tidak ada pilihan'}
    />
  );
}
