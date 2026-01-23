/**
 * Mock for lucide-react-native icons
 */
import React from 'react';

const createIconMock = (name: string) => ({
  testID,
  ...props
}: any) =>
  React.createElement('span', {
    'data-testid': testID || name,
    'data-icon': name,
    ...props
  }, name);

export const CheckSquare = createIconMock('CheckSquare');
export const Camera = createIconMock('Camera');
export const AlertCircle = createIconMock('AlertCircle');
export const Truck = createIconMock('Truck');
export const ArrowRight = createIconMock('ArrowRight');
export const Info = createIconMock('Info');
export const Menu = createIconMock('Menu');
export const X = createIconMock('X');
export const Home = createIconMock('Home');
export const MapPin = createIconMock('MapPin');
export const Package = createIconMock('Package');
export const Settings = createIconMock('Settings');
export const User = createIconMock('User');
export const Users = createIconMock('Users');
export const LogOut = createIconMock('LogOut');
export const Clock = createIconMock('Clock');
export const CheckCircle = createIconMock('CheckCircle');
export const XCircle = createIconMock('XCircle');
export const Plus = createIconMock('Plus');
export const Minus = createIconMock('Minus');
export const ChevronDown = createIconMock('ChevronDown');
export const ChevronUp = createIconMock('ChevronUp');
export const ChevronLeft = createIconMock('ChevronLeft');
export const ChevronRight = createIconMock('ChevronRight');
export const Search = createIconMock('Search');
export const Filter = createIconMock('Filter');
export const RefreshCw = createIconMock('RefreshCw');
export const Download = createIconMock('Download');
export const Upload = createIconMock('Upload');
export const FileText = createIconMock('FileText');
export const AlertTriangle = createIconMock('AlertTriangle');
export const Bell = createIconMock('Bell');
export const Shield = createIconMock('Shield');
export const Lock = createIconMock('Lock');
export const Unlock = createIconMock('Unlock');
export const Eye = createIconMock('Eye');
export const EyeOff = createIconMock('EyeOff');
export const Navigation = createIconMock('Navigation');
export const Phone = createIconMock('Phone');
export const Mail = createIconMock('Mail');
export const Calendar = createIconMock('Calendar');
export const FileEdit = createIconMock('FileEdit');
export const Trash2 = createIconMock('Trash2');
export const MoreVertical = createIconMock('MoreVertical');
export const ZoomIn = createIconMock('ZoomIn');
export const ZoomOut = createIconMock('ZoomOut');
