/**
 * NEXUS Fleet Management Platform
 *
 * Component: Audit Log Filters
 *
 * Filter controls for audit log viewer including search bar,
 * date range picker, action type filter, and clear button.
 *
 * @module components/audit/AuditLogFilters
 */

import React, { useState } from 'react';
import type { ReactNode } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import {
  X,
  ChevronDown,
  Search,
  Calendar,
  Filter,
} from 'lucide-react-native';
import type {
  DateRangePreset,
  FilterState,
} from './types';
import { ACTION_TYPES, DATE_RANGES } from './types';

interface AuditLogFiltersProps {
  filters: FilterState;
  onFilterChange: (filters: FilterState) => void;
  onClearFilters: () => void;
  hasActiveFilters: boolean;
}

/**
 * Severity badge component for filter indicators
 */
interface FilterBadgeProps {
  children: ReactNode;
  variant?: 'active' | 'inactive';
}

const FilterBadge: React.FC<FilterBadgeProps> = ({ children, variant = 'inactive' }) => {
  const activeClasses = variant === 'active'
    ? 'border-primary bg-primary/5'
    : 'border-slate-200 bg-white';

  return (
    <View className={`px-3 py-2 rounded-xl border-2 ${activeClasses}`}>
      {children}
    </View>
  );
};

/**
 * Dropdown menu for filter options
 */
interface DropdownMenuProps {
  visible: boolean;
  options: Array<{ value: string; label: string }>;
  selectedValue: string;
  onSelect: (value: string) => void;
  maxHeight?: number;
}

const DropdownMenu: React.FC<DropdownMenuProps> = ({
  visible,
  options,
  selectedValue,
  onSelect,
  maxHeight,
}) => {
  if (!visible) return null;

  return (
    <View className={`absolute top-16 left-4 right-4 bg-white border border-slate-200 rounded-xl shadow-lg z-10 ${maxHeight ? 'max-h-64' : ''}`}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {options.map((option) => (
          <TouchableOpacity
            key={option.value}
            className={`px-4 py-3 border-b border-slate-100 last:border-b-0 ${
              selectedValue === option.value ? 'bg-primary/5' : ''
            }`}
            onPress={() => onSelect(option.value)}
          >
            <Text
              className={`text-sm font-semibold ${
                selectedValue === option.value ? 'text-primary' : 'text-slate-700'
              }`}
            >
              {option.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
};

/**
 * Main filter bar component
 */
export const AuditLogFilters: React.FC<AuditLogFiltersProps> = ({
  filters,
  onFilterChange,
  onClearFilters,
  hasActiveFilters,
}) => {
  const [showDateMenu, setShowDateMenu] = useState(false);
  const [showActionMenu, setShowActionMenu] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const handleDateRangeSelect = (value: string) => {
    onFilterChange({ ...filters, dateRange: value as DateRangePreset });
    setShowDateMenu(false);
  };

  const handleActionSelect = (action: string) => {
    onFilterChange({ ...filters, action: action || undefined });
    setShowActionMenu(false);
  };

  const handleSearchChange = (text: string) => {
    setSearchQuery(text);
    onFilterChange({ ...filters, userId: text || undefined });
  };

  const isDateFilterActive = filters.dateRange !== 'all';
  const isActionFilterActive = !!filters.action;

  return (
    <View className="bg-white border-b border-slate-200 px-4 py-3">
      {/* Search Bar */}
      <View className="flex-row items-center bg-slate-100 rounded-xl px-3 py-2 mb-3">
        <Search size={18} color="#64748B" strokeWidth={2} />
        <TextInput
          className="flex-1 text-slate-900 text-sm ml-2"
          placeholder="Search by user ID..."
          value={searchQuery}
          onChangeText={handleSearchChange}
          placeholderTextColor="#94A3B8"
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => handleSearchChange('')}>
            <X size={18} color="#64748B" strokeWidth={2} />
          </TouchableOpacity>
        )}
      </View>

      {/* Filter Buttons */}
      <View className="flex-row space-x-2">
        {/* Date Range Filter */}
        <TouchableOpacity
          className="flex-1 flex-row items-center justify-between"
          onPress={() => {
            setShowDateMenu(!showDateMenu);
            setShowActionMenu(false);
          }}
        >
          <FilterBadge variant={isDateFilterActive ? 'active' : 'inactive'}>
            <View className="flex-row items-center">
              <Calendar size={16} color={isDateFilterActive ? '#0EA5E9' : '#64748B'} strokeWidth={2} />
              <Text
                className={`ml-2 text-sm font-semibold ${
                  isDateFilterActive ? 'text-primary' : 'text-slate-700'
                }`}
              >
                {DATE_RANGES.find((r) => r.value === filters.dateRange)?.label || 'Date Range'}
              </Text>
            </View>
          </FilterBadge>
          <ChevronDown size={16} color="#64748B" strokeWidth={2} />
        </TouchableOpacity>

        {/* Action Filter */}
        <TouchableOpacity
          className="flex-1 flex-row items-center justify-between"
          onPress={() => {
            setShowActionMenu(!showActionMenu);
            setShowDateMenu(false);
          }}
        >
          <FilterBadge variant={isActionFilterActive ? 'active' : 'inactive'}>
            <View className="flex-row items-center">
              <Filter size={16} color={isActionFilterActive ? '#0EA5E9' : '#64748B'} strokeWidth={2} />
              <Text className={`ml-2 text-sm font-semibold ${isActionFilterActive ? 'text-primary' : 'text-slate-700'}`}>
                {filters.action
                  ? ACTION_TYPES.find((t) => t.value === filters.action)?.label || 'Action'
                  : 'Action'}
              </Text>
            </View>
          </FilterBadge>
          <ChevronDown size={16} color="#64748B" strokeWidth={2} />
        </TouchableOpacity>
      </View>

      {/* Clear Filters Button */}
      {hasActiveFilters && (
        <TouchableOpacity
          className="mt-3 flex-row items-center justify-center py-2 rounded-lg bg-slate-100"
          onPress={onClearFilters}
        >
          <X size={16} color="#64748B" strokeWidth={2} />
          <Text className="text-slate-600 text-sm font-semibold ml-2">Clear Filters</Text>
        </TouchableOpacity>
      )}

      {/* Date Range Menu */}
      <DropdownMenu
        visible={showDateMenu}
        options={DATE_RANGES}
        selectedValue={filters.dateRange}
        onSelect={handleDateRangeSelect}
      />

      {/* Action Menu */}
      <DropdownMenu
        visible={showActionMenu}
        options={ACTION_TYPES}
        selectedValue={filters.action || ''}
        onSelect={handleActionSelect}
        maxHeight={256}
      />
    </View>
  );
};
