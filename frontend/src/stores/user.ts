import { defineStore } from 'pinia'
import { ref, computed, watch } from 'vue'
import { mockUsers, type User } from '@/mock/data'
import type { OperationLog } from '@/mock/data'
import { mockLogs } from '@/mock/data'

const USERS_STORAGE_KEY = 'pethome-users'
const LOGS_STORAGE_KEY = 'pethome-logs'

function loadUsers(): User[] {
  const saved = localStorage.getItem(USERS_STORAGE_KEY)
  if (saved) {
    try {
      return JSON.parse(saved)
    } catch {
      return [...mockUsers]
    }
  }
  return [...mockUsers]
}

function saveUsers(users: User[]) {
  localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users))
}

function loadLogs(): OperationLog[] {
  const saved = localStorage.getItem(LOGS_STORAGE_KEY)
  if (saved) {
    try {
      return JSON.parse(saved)
    } catch {
      return [...mockLogs]
    }
  }
  return [...mockLogs]
}

function saveLogs(logs: OperationLog[]) {
  localStorage.setItem(LOGS_STORAGE_KEY, JSON.stringify(logs))
}

export const useUserStore = defineStore('user', () => {
  const currentUser = ref<User | null>(null)
  const token = ref<string | null>(localStorage.getItem('token'))
  const users = ref<User[]>(loadUsers())
  const logs = ref<OperationLog[]>(loadLogs())

  watch(users, (newUsers) => {
    saveUsers(newUsers)
  }, { deep: true })

  watch(logs, (newLogs) => {
    saveLogs(newLogs)
  }, { deep: true })

  const isLoggedIn = computed(() => !!token.value && !!currentUser.value)
  const isAdmin = computed(() => currentUser.value?.role === 'admin')

  function login(username: string, password: string): { success: boolean; message: string } {
    const user = users.value.find(u => u.username === username && u.password === password)
    if (!user) return { success: false, message: '用户名或密码错误' }
    if (user.status === 'disabled') return { success: false, message: '该账号已被禁用，请联系管理员' }
    currentUser.value = user
    token.value = `mock-token-${user.id}-${Date.now()}`
    localStorage.setItem('token', token.value)
    localStorage.setItem('userId', String(user.id))
    addLog(user, '登录', '系统', `${user.nickname} 登录系统`)
    return { success: true, message: '登录成功' }
  }

  function logout() {
    if (currentUser.value) {
      addLog(currentUser.value, '登出', '系统', `${currentUser.value.nickname} 退出系统`)
    }
    currentUser.value = null
    token.value = null
    localStorage.removeItem('token')
    localStorage.removeItem('userId')
  }

  function restoreSession() {
    const savedId = localStorage.getItem('userId')
    if (token.value && savedId) {
      const user = users.value.find(u => u.id === Number(savedId))
      if (user && user.status === 'active') {
        currentUser.value = user
      } else {
        logout()
      }
    }
  }

  function toggleUserStatus(userId: number) {
    const user = users.value.find(u => u.id === userId)
    if (user) {
      user.status = user.status === 'active' ? 'disabled' : 'active'
      const action = user.status === 'active' ? '启用' : '禁用'
      addLog(currentUser.value!, action, '用户', `${action}用户：${user.nickname}`)
    }
  }

  function addLog(user: User, action: string, target: string, detail: string) {
    logs.value.unshift({
      id: logs.value.length > 0 ? Math.max(...logs.value.map(l => l.id)) + 1 : 1,
      userId: user.id,
      username: user.nickname,
      action, target, detail,
      createdAt: new Date().toLocaleString('zh-CN'),
    })
  }

  return {
    currentUser, token, users, logs,
    isLoggedIn, isAdmin,
    login, logout, restoreSession, toggleUserStatus, addLog,
  }
})
