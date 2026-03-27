import { useState, useCallback, useRef } from 'react';
import { AutoComplete, message } from 'antd';
import { SearchOutlined } from '@ant-design/icons';
import { usePOISearch } from '@/hooks/usePOISearch';
import { useCommunity, useMapState } from '@/store';
import type { POIResult } from '@/hooks/usePOISearch';

interface SearchBarProps {
  mapRef: React.RefObject<AMap.Map | null>;
}

export default function SearchBar({ mapRef }: SearchBarProps) {
  const [options, setOptions] = useState<
    { value: string; label: string; data: POIResult }[]
  >([]);
  const [searchValue, setSearchValue] = useState('');
  const { search, flyTo } = usePOISearch({ map: mapRef });
  const { communities, addCommunity } = useCommunity();
  const { selectCommunity } = useMapState();
  const timerRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const optionsRef = useRef(options);
  optionsRef.current = options;

  const handleSearch = useCallback(
    (value: string) => {
      setSearchValue(value);
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
      if (!value.trim()) {
        setOptions([]);
        return;
      }
      timerRef.current = setTimeout(async () => {
        const results = await search(value);
        setOptions(
          results.map((r) => ({
            value: r.id,
            label: `${r.name} - ${r.address}`,
            data: r,
          }))
        );
      }, 300);
    },
    [search]
  );

  const handleSelect = useCallback(
    async (value: string) => {
      const option = optionsRef.current.find((o) => o.value === value);
      if (!option) return;
      const poi = option.data;

      flyTo(poi.location);

      const existing = communities.find((c) => c.name === poi.name);
      if (existing) {
        selectCommunity(existing.id);
        message.info(`已定位到「${poi.name}」`);
      } else {
        try {
          await addCommunity(poi.name, poi.address, poi.location);
          message.success(`已添加「${poi.name}」到列表`);
        } catch {
          message.error('添加失败');
        }
      }

      setSearchValue('');
      setOptions([]);
    },
    [flyTo, communities, addCommunity, selectCommunity]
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
        options={options}
        onSearch={handleSearch}
        onSelect={handleSelect}
        value={searchValue}
        placeholder="搜索小区名称..."
      />
    </div>
  );
}
