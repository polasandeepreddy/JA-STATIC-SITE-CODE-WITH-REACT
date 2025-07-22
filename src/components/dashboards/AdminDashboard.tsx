import React, { useState, useEffect } from 'react';
import { Layout } from '../Layout';
import { 
  Users, 
  FileText, 
  Plus, 
  Trash2, 
  Edit3,
  Activity,
  TrendingUp,
  Clock,
  CheckCircle,
  Download,
  Upload,
  Search,
  Filter,
  Eye,
  MapPin,
  Building,
  Calendar,
  DollarSign,
  AlertTriangle,
  RefreshCw,
  MoreVertical,
  Archive,
  Star,
  Copy,
  X
} from 'lucide-react';
import { User, PropertyFile } from '../../types';
import { userService, fileService, statsService, exportData, importData, clearAllData } from '../../services/localStorage';
import { useNotifications } from '../../contexts/NotificationContext';

export const AdminDashboard: React.FC = () => {
  const { addNotification } = useNotifications();
  const [activeTab, setActiveTab] = useState<'overview' | 'employees' | 'files' | 'settings'>('overview');
  const [showAddEmployee, setShowAddEmployee] = useState(false);
  const [employees, setEmployees] = useState<User[]>([]);
  const [files, setFiles] = useState<PropertyFile[]>([]);
  const [filteredFiles, setFilteredFiles] = useState<PropertyFile[]>([]);
  const [stats, setStats] = useState<any>({});
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'date' | 'status' | 'bank' | 'value'>('date');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [selectedFiles, setSelectedFiles] = useState<string[]>([]);
  const [showFileDetails, setShowFileDetails] = useState<string | null>(null);
  const [newEmployee, setNewEmployee] = useState({
    fullName: '',
    email: '',
    mobileNumber: '',
    position: 'coordinator' as User['position']
  });

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    filterAndSortFiles();
  }, [files, searchTerm, statusFilter, sortBy, sortOrder]);

  const loadData = () => {
    const allFiles = fileService.getAll();
    const allEmployees = userService.getAll();
    const systemStats = statsService.getOverallStats();
    
    setEmployees(allEmployees);
    setFiles(allFiles);
    setStats(systemStats);
    
    // Real-time notification for data refresh
    addNotification({
      type: 'info',
      title: '🔄 Data Refreshed',
      message: `Loaded ${allFiles.length} files and ${allEmployees.length} employees`
    });
  };

  const filterAndSortFiles = () => {
    let filtered = [...files];

    // Apply search filter
    if (searchTerm) {
      filtered = filtered.filter(file => 
        file.fileId.toLowerCase().includes(searchTerm.toLowerCase()) ||
        file.bankName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        file.ownerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        file.propertyAddress.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Apply status filter
    if (statusFilter !== 'all') {
      filtered = filtered.filter(file => file.status === statusFilter);
    }

    // Apply sorting
    filtered.sort((a, b) => {
      let comparison = 0;
      
      switch (sortBy) {
        case 'date':
          comparison = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
          break;
        case 'status':
          comparison = a.status.localeCompare(b.status);
          break;
        case 'bank':
          comparison = a.bankName.localeCompare(b.bankName);
          break;
        case 'value':
          const aValue = a.propertyData?.valuation.estimatedValue || 0;
          const bValue = b.propertyData?.valuation.estimatedValue || 0;
          comparison = aValue - bValue;
          break;
      }
      
      return sortOrder === 'desc' ? -comparison : comparison;
    });

    setFilteredFiles(filtered);
  };

  const handleAddEmployee = (e: React.FormEvent) => {
    e.preventDefault();
    userService.create(newEmployee);
    loadData();
    setShowAddEmployee(false);
    setNewEmployee({
      fullName: '',
      email: '',
      mobileNumber: '',
      position: 'coordinator'
    });
    
    addNotification({
      type: 'success',
      title: '👤 Employee Added',
      message: `${newEmployee.fullName} has been successfully added to the system.`
    });
  };

  const handleDeleteEmployee = (id: string) => {
    const employee = employees.find(e => e.id === id);
    if (window.confirm(`Are you sure you want to delete ${employee?.fullName}?`)) {
      userService.delete(id);
      loadData();
      
      addNotification({
        type: 'warning',
        title: '🗑️ Employee Removed',
        message: `${employee?.fullName} has been removed from the system.`
      });
    }
  };

  const handleDeleteFile = (id: string) => {
    const file = files.find(f => f.id === id);
    if (window.confirm(`Are you sure you want to delete file ${file?.fileId}?`)) {
      fileService.delete(id);
      loadData();
      
      addNotification({
        type: 'warning',
        title: '🗑️ File Deleted',
        message: `Property file ${file?.fileId} has been permanently deleted.`
      });
    }
  };

  const handleBulkDelete = () => {
    if (selectedFiles.length === 0) return;
    
    if (window.confirm(`Are you sure you want to delete ${selectedFiles.length} selected files?`)) {
      selectedFiles.forEach(fileId => {
        fileService.delete(fileId);
      });
      setSelectedFiles([]);
      loadData();
      
      addNotification({
        type: 'warning',
        title: '🗑️ Bulk Delete Complete',
        message: `${selectedFiles.length} files have been permanently deleted.`
      });
    }
  };

  const handleFileSelect = (fileId: string) => {
    setSelectedFiles(prev => 
      prev.includes(fileId) 
        ? prev.filter(id => id !== fileId)
        : [...prev, fileId]
    );
  };

  const handleSelectAll = () => {
    if (selectedFiles.length === filteredFiles.length) {
      setSelectedFiles([]);
    } else {
      setSelectedFiles(filteredFiles.map(f => f.id));
    }
  };

  const handleExportData = () => {
    const data = exportData();
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `propertyflow-backup-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    addNotification({
      type: 'success',
      title: '📥 Data Exported',
      message: 'System backup has been downloaded successfully.'
    });
  };

  const handleImportData = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const content = e.target?.result as string;
        if (importData(content)) {
          loadData();
          addNotification({
            type: 'success',
            title: '📤 Data Imported',
            message: 'System data has been successfully restored from backup.'
          });
        } else {
          addNotification({
            type: 'error',
            title: '❌ Import Failed',
            message: 'Error importing data. Please check the file format.'
          });
        }
      };
      reader.readAsText(file);
    }
  };

  const handleClearAllData = () => {
    if (window.confirm('Are you sure you want to clear all data? This action cannot be undone.')) {
      clearAllData();
      loadData();
      addNotification({
        type: 'warning',
        title: '🧹 Data Cleared',
        message: 'All system data has been permanently cleared.'
      });
    }
  };

  const getRoleColor = (position: string) => {
    switch (position) {
      case 'admin': return 'bg-purple-100 text-purple-800';
      case 'coordinator': return 'bg-blue-100 text-blue-800';
      case 'validator': return 'bg-emerald-100 text-emerald-800';
      case 'key-in': return 'bg-amber-100 text-amber-800';
      case 'verification': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'validation': return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'data-entry': return 'bg-purple-100 text-purple-800 border-purple-200';
      case 'verification': return 'bg-orange-100 text-orange-800 border-orange-200';
      case 'ready-to-print': return 'bg-emerald-100 text-emerald-800 border-emerald-200';
      case 'completed': return 'bg-green-100 text-green-800 border-green-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending': return <Clock className="h-3 w-3" />;
      case 'validation': return <MapPin className="h-3 w-3" />;
      case 'data-entry': return <Edit3 className="h-3 w-3" />;
      case 'verification': return <CheckCircle className="h-3 w-3" />;
      case 'ready-to-print': return <FileText className="h-3 w-3" />;
      case 'completed': return <CheckCircle className="h-3 w-3" />;
      default: return <FileText className="h-3 w-3" />;
    }
  };

  const getEmployeeName = (employeeId: string) => {
    const employee = employees.find(e => e.id === employeeId);
    return employee ? employee.fullName : 'Unknown';
  };

  const recentActivity = files
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    .slice(0, 10)
    .map(file => ({
      id: file.id,
      action: `File ${file.fileId} status changed to ${file.status}`,
      user: 'System',
      time: new Date(file.updatedAt).toLocaleString(),
      type: file.status === 'completed' ? 'success' : file.status === 'verification' ? 'warning' : 'info'
    }));

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'success': return <CheckCircle className="h-4 w-4 text-emerald-500" />;
      case 'warning': return <Clock className="h-4 w-4 text-amber-500" />;
      case 'info': return <FileText className="h-4 w-4 text-blue-500" />;
      default: return <Activity className="h-4 w-4 text-gray-500" />;
    }
  };

  return (
    <Layout title="Admin Dashboard">
      <div className="space-y-6">
        {/* Navigation Tabs */}
        <div className="border-b border-gray-200">
          <nav className="-mb-px flex space-x-8">
            <button
              onClick={() => setActiveTab('overview')}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'overview'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Overview
            </button>
            <button
              onClick={() => setActiveTab('employees')}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'employees'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Employees
            </button>
            <button
              onClick={() => setActiveTab('files')}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'files'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              All Files ({files.length})
            </button>
            <button
              onClick={() => setActiveTab('settings')}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'settings'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Settings
            </button>
          </nav>
        </div>

        {activeTab === 'overview' && (
          <>
            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-6">
              <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-200">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Total Files</p>
                    <p className="text-2xl font-bold text-gray-900">{stats.totalFiles || 0}</p>
                  </div>
                  <FileText className="h-6 w-6 text-blue-600" />
                </div>
              </div>

              <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-200">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Validation</p>
                    <p className="text-2xl font-bold text-blue-600">{stats.validationFiles || 0}</p>
                  </div>
                  <Clock className="h-6 w-6 text-blue-600" />
                </div>
              </div>

              <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-200">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Data Entry</p>
                    <p className="text-2xl font-bold text-purple-600">{stats.dataEntryFiles || 0}</p>
                  </div>
                  <Edit3 className="h-6 w-6 text-purple-600" />
                </div>
              </div>

              <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-200">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Verification</p>
                    <p className="text-2xl font-bold text-amber-600">{stats.verificationFiles || 0}</p>
                  </div>
                  <CheckCircle className="h-6 w-6 text-amber-600" />
                </div>
              </div>

              <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-200">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Completed</p>
                    <p className="text-2xl font-bold text-emerald-600">{stats.completedFiles || 0}</p>
                  </div>
                  <CheckCircle className="h-6 w-6 text-emerald-600" />
                </div>
              </div>

              <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-200">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Employees</p>
                    <p className="text-2xl font-bold text-purple-600">{stats.totalUsers || 0}</p>
                  </div>
                  <Users className="h-6 w-6 text-purple-600" />
                </div>
              </div>
            </div>

            {/* Recent Activity */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200">
              <div className="px-6 py-4 border-b border-gray-200">
                <h3 className="text-lg font-semibold text-gray-900">Recent Activity</h3>
              </div>
              <div className="divide-y divide-gray-200 max-h-96 overflow-y-auto">
                {recentActivity.map((activity) => (
                  <div key={activity.id} className="p-4 flex items-center space-x-3">
                    {getActivityIcon(activity.type)}
                    <div className="flex-1">
                      <p className="text-sm text-gray-900">{activity.action}</p>
                      <p className="text-xs text-gray-500">{activity.time}</p>
                    </div>
                  </div>
                ))}
                
                {recentActivity.length === 0 && (
                  <div className="text-center py-12">
                    <Activity className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-500">No recent activity.</p>
                  </div>
                )}
              </div>
            </div>
          </>
        )}

        {activeTab === 'employees' && (
          <>
            {/* Employee Management Header */}
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-semibold text-gray-900">Employee Management</h2>
              <button
                onClick={() => setShowAddEmployee(true)}
                className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center space-x-2 transition-colors"
              >
                <Plus className="h-4 w-4" />
                <span>Add Employee</span>
              </button>
            </div>

            {/* Employees Table */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Employee
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Contact
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Role
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Joined
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {employees.map((employee) => (
                      <tr key={employee.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            <div className="h-8 w-8 bg-gray-300 rounded-full flex items-center justify-center">
                              <Users className="h-4 w-4 text-gray-600" />
                            </div>
                            <div className="ml-3">
                              <p className="text-sm font-medium text-gray-900">{employee.fullName}</p>
                              <p className="text-sm text-gray-500">{employee.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {employee.mobileNumber}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${getRoleColor(employee.position)}`}>
                            {employee.position.charAt(0).toUpperCase() + employee.position.slice(1).replace('-', ' ')}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {new Date(employee.createdAt).toLocaleDateString()}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                          <div className="flex space-x-2">
                            <button 
                              className="text-blue-600 hover:text-blue-900"
                              title="Edit employee"
                            >
                              <Edit3 className="h-4 w-4" />
                            </button>
                            <button 
                              onClick={() => handleDeleteEmployee(employee.id)}
                              className="text-red-600 hover:text-red-900"
                              title="Delete employee"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {activeTab === 'files' && (
          <>
            {/* File Management Header */}
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
              <div>
                <h2 className="text-xl font-semibold text-gray-900">All Property Files</h2>
                <p className="text-sm text-gray-600">Comprehensive view of all files in the system</p>
              </div>
              
              <div className="flex items-center space-x-3">
                <button
                  onClick={loadData}
                  className="bg-gray-100 hover:bg-gray-200 text-gray-700 px-3 py-2 rounded-lg flex items-center space-x-2 transition-colors"
                >
                  <RefreshCw className="h-4 w-4" />
                  <span>Refresh</span>
                </button>
                
                {selectedFiles.length > 0 && (
                  <button
                    onClick={handleBulkDelete}
                    className="bg-red-600 hover:bg-red-700 text-white px-3 py-2 rounded-lg flex items-center space-x-2 transition-colors"
                  >
                    <Trash2 className="h-4 w-4" />
                    <span>Delete ({selectedFiles.length})</span>
                  </button>
                )}
              </div>
            </div>

            {/* Filters and Search */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* Search */}
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search files..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                {/* Status Filter */}
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="all">All Statuses</option>
                  <option value="pending">Pending</option>
                  <option value="validation">Validation</option>
                  <option value="data-entry">Data Entry</option>
                  <option value="verification">Verification</option>
                  <option value="ready-to-print">Ready to Print</option>
                  <option value="completed">Completed</option>
                </select>

                {/* Sort By */}
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as any)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="date">Sort by Date</option>
                  <option value="status">Sort by Status</option>
                  <option value="bank">Sort by Bank</option>
                  <option value="value">Sort by Value</option>
                </select>

                {/* Sort Order */}
                <select
                  value={sortOrder}
                  onChange={(e) => setSortOrder(e.target.value as any)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="desc">Newest First</option>
                  <option value="asc">Oldest First</option>
                </select>
              </div>
            </div>

            {/* Files Table */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200">
              <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={selectedFiles.length === filteredFiles.length && filteredFiles.length > 0}
                      onChange={handleSelectAll}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span className="ml-2 text-sm text-gray-700">
                      Select All ({filteredFiles.length})
                    </span>
                  </label>
                </div>
                <div className="text-sm text-gray-500">
                  Showing {filteredFiles.length} of {files.length} files
                </div>
              </div>
              
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Select
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        File ID
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Bank & Property
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Owner
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Team
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Status
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Value
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Created
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {filteredFiles.map((file) => (
                      <tr key={file.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <input
                            type="checkbox"
                            checked={selectedFiles.includes(file.id)}
                            onChange={() => handleFileSelect(file.id)}
                            className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                          />
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            <span className="text-sm font-medium text-gray-900">{file.fileId}</span>
                            {file.status === 'completed' && (
                              <Star className="h-4 w-4 text-yellow-500 ml-2" />
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            <Building className="h-4 w-4 text-gray-400 mr-2" />
                            <div>
                              <p className="text-sm font-medium text-gray-900">{file.bankName}</p>
                              <p className="text-xs text-gray-500 truncate max-w-xs">{file.propertyAddress}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div>
                            <p className="text-sm font-medium text-gray-900">{file.ownerName}</p>
                            <p className="text-xs text-gray-500">{file.ownerContact}</p>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-xs space-y-1">
                            <div className="flex items-center">
                              <span className="text-gray-500 w-12">Val:</span>
                              <span className="font-medium">{getEmployeeName(file.validatorId)}</span>
                            </div>
                            <div className="flex items-center">
                              <span className="text-gray-500 w-12">Key:</span>
                              <span className="font-medium">{getEmployeeName(file.keyInOperatorId)}</span>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`inline-flex items-center px-2 py-1 text-xs font-medium rounded-full border ${getStatusColor(file.status)}`}>
                            {getStatusIcon(file.status)}
                            <span className="ml-1">{file.status.charAt(0).toUpperCase() + file.status.slice(1).replace('-', ' ')}</span>
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm">
                            {file.propertyData?.valuation.estimatedValue ? (
                              <div>
                                <p className="font-medium text-green-600">
                                  ${file.propertyData.valuation.estimatedValue.toLocaleString()}
                                </p>
                                <p className="text-xs text-gray-500">
                                  {file.propertyData.measurements.area} sq ft
                                </p>
                              </div>
                            ) : (
                              <span className="text-gray-400">Not valued</span>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm">
                            <p className="text-gray-900">{new Date(file.createdAt).toLocaleDateString()}</p>
                            <p className="text-xs text-gray-500">{new Date(file.createdAt).toLocaleTimeString()}</p>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                          <div className="flex items-center space-x-2">
                            <button 
                              onClick={() => setShowFileDetails(showFileDetails === file.id ? null : file.id)}
                              className="text-blue-600 hover:text-blue-900"
                              title="View details"
                            >
                              <Eye className="h-4 w-4" />
                            </button>
                            <button 
                              className="text-gray-600 hover:text-gray-900"
                              title="Edit file"
                            >
                              <Edit3 className="h-4 w-4" />
                            </button>
                            <button 
                              onClick={() => handleDeleteFile(file.id)}
                              className="text-red-600 hover:text-red-900"
                              title="Delete file"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              
              {filteredFiles.length === 0 && (
                <div className="text-center py-12">
                  <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-500">
                    {searchTerm || statusFilter !== 'all' 
                      ? 'No files match your search criteria.' 
                      : 'No files in the system yet.'
                    }
                  </p>
                </div>
              )}
            </div>

            {/* File Details Modal */}
            {showFileDetails && (
              <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
                  {(() => {
                    const file = files.find(f => f.id === showFileDetails);
                    if (!file) return null;
                    
                    return (
                      <div className="p-6">
                        <div className="flex items-center justify-between mb-6">
                          <h3 className="text-lg font-semibold text-gray-900">File Details - {file.fileId}</h3>
                          <button
                            onClick={() => setShowFileDetails(null)}
                            className="text-gray-400 hover:text-gray-600"
                          >
                            <X className="h-6 w-6" />
                          </button>
                        </div>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          {/* Basic Information */}
                          <div className="space-y-4">
                            <div>
                              <h4 className="font-medium text-gray-900 mb-2">Basic Information</h4>
                              <div className="bg-gray-50 rounded-lg p-4 space-y-2">
                                <div><span className="text-gray-600">Bank:</span> <span className="font-medium">{file.bankName}</span></div>
                                <div><span className="text-gray-600">Owner:</span> <span className="font-medium">{file.ownerName}</span></div>
                                <div><span className="text-gray-600">Contact:</span> <span className="font-medium">{file.ownerContact}</span></div>
                                <div><span className="text-gray-600">Address:</span> <span className="font-medium">{file.propertyAddress}</span></div>
                              </div>
                            </div>
                            
                            {/* Team Assignment */}
                            <div>
                              <h4 className="font-medium text-gray-900 mb-2">Team Assignment</h4>
                              <div className="bg-gray-50 rounded-lg p-4 space-y-2">
                                <div><span className="text-gray-600">Coordinator:</span> <span className="font-medium">{getEmployeeName(file.coordinatorId)}</span></div>
                                <div><span className="text-gray-600">Validator:</span> <span className="font-medium">{getEmployeeName(file.validatorId)}</span></div>
                                <div><span className="text-gray-600">Key-In Operator:</span> <span className="font-medium">{getEmployeeName(file.keyInOperatorId)}</span></div>
                              </div>
                            </div>
                          </div>
                          
                          {/* Property Data */}
                          <div className="space-y-4">
                            {file.propertyData && (
                              <div>
                                <h4 className="font-medium text-gray-900 mb-2">Property Data</h4>
                                <div className="bg-gray-50 rounded-lg p-4 space-y-2">
                                  <div><span className="text-gray-600">Area:</span> <span className="font-medium">{file.propertyData.measurements.area} sq ft</span></div>
                                  <div><span className="text-gray-600">Type:</span> <span className="font-medium">{file.propertyData.constructionDetails.type}</span></div>
                                  <div><span className="text-gray-600">Year Built:</span> <span className="font-medium">{file.propertyData.constructionDetails.yearBuilt}</span></div>
                                  <div><span className="text-gray-600">Estimated Value:</span> <span className="font-medium text-green-600">${file.propertyData.valuation.estimatedValue.toLocaleString()}</span></div>
                                </div>
                              </div>
                            )}
                            
                            {/* Validation Data */}
                            {file.validationData && (
                              <div>
                                <h4 className="font-medium text-gray-900 mb-2">Validation Data</h4>
                                <div className="bg-gray-50 rounded-lg p-4 space-y-2">
                                  <div><span className="text-gray-600">Condition:</span> <span className="font-medium">{file.validationData.propertyCondition}</span></div>
                                  <div><span className="text-gray-600">Visit Date:</span> <span className="font-medium">{file.validationData.visitDate}</span></div>
                                  <div><span className="text-gray-600">Photos:</span> <span className="font-medium">{file.validationData.photos.length} uploaded</span></div>
                                  <div><span className="text-gray-600">GPS:</span> <span className="font-medium">{file.validationData.gpsLocation.lat}, {file.validationData.gpsLocation.lng}</span></div>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                        
                        {/* Timeline */}
                        <div className="mt-6">
                          <h4 className="font-medium text-gray-900 mb-2">Timeline</h4>
                          <div className="bg-gray-50 rounded-lg p-4">
                            <div className="flex items-center space-x-2 text-sm">
                              <Calendar className="h-4 w-4 text-gray-400" />
                              <span className="text-gray-600">Created:</span>
                              <span className="font-medium">{new Date(file.createdAt).toLocaleString()}</span>
                            </div>
                            <div className="flex items-center space-x-2 text-sm mt-1">
                              <Clock className="h-4 w-4 text-gray-400" />
                              <span className="text-gray-600">Last Updated:</span>
                              <span className="font-medium">{new Date(file.updatedAt).toLocaleString()}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </div>
            )}
          </>
        )}

        {activeTab === 'settings' && (
          <div className="space-y-6">
            <h2 className="text-xl font-semibold text-gray-900">System Settings</h2>
            
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Data Management</h3>
              
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                  <div>
                    <h4 className="font-medium text-gray-900">Export Data</h4>
                    <p className="text-sm text-gray-600">Download all system data as a backup file</p>
                  </div>
                  <button
                    onClick={handleExportData}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center space-x-2 transition-colors"
                  >
                    <Download className="h-4 w-4" />
                    <span>Export</span>
                  </button>
                </div>

                <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                  <div>
                    <h4 className="font-medium text-gray-900">Import Data</h4>
                    <p className="text-sm text-gray-600">Restore system data from a backup file</p>
                  </div>
                  <div>
                    <input
                      type="file"
                      accept=".json"
                      onChange={handleImportData}
                      className="hidden"
                      id="import-data"
                    />
                    <label
                      htmlFor="import-data"
                      className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg flex items-center space-x-2 transition-colors cursor-pointer"
                    >
                      <Upload className="h-4 w-4" />
                      <span>Import</span>
                    </label>
                  </div>
                </div>

                <div className="flex items-center justify-between p-4 bg-red-50 rounded-lg border border-red-200">
                  <div>
                    <h4 className="font-medium text-red-900">Clear All Data</h4>
                    <p className="text-sm text-red-600">Permanently delete all system data (cannot be undone)</p>
                  </div>
                  <button
                    onClick={handleClearAllData}
                    className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg flex items-center space-x-2 transition-colors"
                  >
                    <Trash2 className="h-4 w-4" />
                    <span>Clear All</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Add Employee Modal */}
        {showAddEmployee && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-lg max-w-md w-full p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Add New Employee</h3>
              
              <form onSubmit={handleAddEmployee} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={newEmployee.fullName}
                    onChange={(e) => setNewEmployee({...newEmployee, fullName: e.target.value})}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Enter full name"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={newEmployee.email}
                    onChange={(e) => setNewEmployee({...newEmployee, email: e.target.value})}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Enter email address"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Mobile Number *
                  </label>
                  <input
                    type="tel"
                    required
                    value={newEmployee.mobileNumber}
                    onChange={(e) => setNewEmployee({...newEmployee, mobileNumber: e.target.value})}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Enter mobile number"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Position *
                  </label>
                  <select
                    required
                    value={newEmployee.position}
                    onChange={(e) => setNewEmployee({...newEmployee, position: e.target.value as User['position']})}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="coordinator">Coordinator</option>
                    <option value="validator">Validator</option>
                    <option value="key-in">Key-In Operator</option>
                    <option value="verification">Verification Officer</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>

                <div className="flex space-x-3 pt-4">
                  <button
                    type="submit"
                    className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-2 px-4 rounded-lg transition-colors"
                  >
                    Add Employee
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAddEmployee(false)}
                    className="flex-1 bg-gray-300 hover:bg-gray-400 text-gray-700 py-2 px-4 rounded-lg transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
};