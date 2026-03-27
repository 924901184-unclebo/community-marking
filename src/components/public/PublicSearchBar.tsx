import { useState, useCallback, useRef } from 'react';
import { AutoComplete } from 'antd';
import { SearchOutlined } from '@ant-design/icons';
import type { Community } from '@/types/community.types';

interface PublicSearchBarProps {
  communities: Community[];
  onSearch: (keyword: string) => Promise<void>;
  onSelect: (community: Community) => void;
}

export default function PublicSearchBar({ communities, onSearch, onSelect }: PublicSearchBarProps) {
  const [options, setOptions] = useState<{ value: string; label: string; data: Community }[]>([]);
  const [searchValue, setSearchValue] = useState('');
  const timerRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  const handleSearch = useCallback(
    (value: string) => {
      setSearchValue(value);
      if (timerRef.current) clearTimeout(timerRef.current);

      if (!value.trim()) {
        setOptions([]);
        onSearch('');
        return;
      }

      timerRef.current = setTimeout(async () => {
        await onSearch(value);
      }, 300);
    },
    [onSearch]
  );

  // Update options when communities change (search results)
  const currentOptions = searchValue.trim()
    ? communities.map((c) => ({
        value: c.id,
        label: `${c.name} - ${c.address}`,
        data: c,
      }))
    : [];

  const handleSelect = useCallback(
    (value: string) => {
      const community = communities.find((c) => c.id === value);
      if (community) {
        onSelect(community);
      }
      setSearchValue('');
      setOptions([]);
    },
    [communities, onSelect]
  );

  return (
    <div className="cm-search-wrapper" style={{ position: 'relative' }}>
      <SearchOutlined
        style={{
          position: 'absolute',
          left: 10,
          top: '50%',
          transform: 'translateY(-50%)',
          color: '#4A9EFF',
          zIndex: 1,
          fontSize: 14,
        }}
      />
      <AutoComplete
        style={{ width: '100%' }}
        options={currentOptions}
        onSearch={handleSearch}
        onSelect={handleSelect}
        value={searchValue}
        placeholder="搜索学校名称..."
      />
    </div>
  );
}
