import { ref, watch } from 'vue'

interface Messages {
  [key: string]: string | Messages
}

const LOCALE_KEY = 'novelsite_locale'
export type Locale = 'en' | 'zh'

const messages: Record<Locale, Messages> = {
  en: {
    app: {
      language: 'Language',
      english: 'English',
      chinese: 'Chinese'
    },
    common: {
      loading: 'Loading...',
      retry: 'Retry',
      uncategorized: 'Uncategorized',
      noIntro: 'No introduction yet',
      save: 'Save',
      edit: 'Edit',
      search: 'Search',
      submit: 'Submit',
      failed: 'Failed'
    },
    book: {
      status: {
        serializing: 'Serializing',
        finished: 'Finished'
      }
    },
    home: {
      library: 'Library',
      ranking: 'Ranking',
      profile: 'Profile',
      publish: 'Publish',
      admin: 'Admin',
      login: 'Login',
      latest: 'Latest Releases',
      latestHint: 'Only books approved by admins are shown',
      startReading: 'Start Reading',
      sameCategory: 'Same Category',
      loadFailed: 'Failed to load'
    },
    books: {
      placeholderKeyword: 'Search by title/author',
      placeholderAuthor: 'Author',
      placeholderCategoryId: 'Category ID',
      ranking: 'Ranking',
      empty: 'No books found',
      loadFailed: 'Failed to load:',
      views: 'Views',
      favorites: 'Favorites',
      score: 'Score',
      addFavorite: 'Favorite',
      removeFavorite: 'Unfavorite',
      loginToFavorite: 'Please log in before adding favorites',
      unknownError: 'Unknown error'
    },
    login: {
      title: 'Sign In',
      email: 'Email',
      password: 'Password',
      passwordHint: 'At least 6 characters',
      submit: 'Sign In',
      noAccount: "Don't have an account?",
      goRegister: 'Sign Up',
      failed: 'Login failed'
    },
    register: {
      title: 'Sign Up',
      email: 'Email',
      password: 'Password',
      passwordHint: 'At least 6 characters',
      role: 'Role',
      reader: 'Reader',
      author: 'Author',
      submit: 'Sign Up and Sign In',
      hasAccount: 'Already have an account?',
      goLogin: 'Sign In',
      failed: 'Registration failed'
    },
    profile: {
      title: 'Profile',
      profileInfo: 'Personal Info',
      nickname: 'Nickname',
      avatar: 'Avatar URL',
      bio: 'Bio',
      saveProfile: 'Save Profile',
      saved: 'Saved',
      saveFailed: 'Save failed',
      myPublished: 'My Published Books',
      noPublished: 'No published books yet',
      myFavorites: 'My Favorites',
      noFavorites: 'No favorites yet'
    },
    author: {
      createTitle: 'Create Book',
      editTitle: 'Edit Book',
      backToProfile: 'Back to Profile',
      title: 'Title',
      authorName: 'Author Name',
      coverUrl: 'Cover URL',
      category: 'Category',
      status: 'Status',
      serializing: 'Serializing',
      finished: 'Finished',
      wordCount: 'Word Count',
      intro: 'Introduction',
      submitReview: 'Submit for Review',
      saveEdit: 'Save Changes',
      deleteBook: 'Delete Book',
      saveSuccess: 'Saved. Book is reset to pending review.',
      createSuccess: 'Created successfully. Please upload TXT content below.',
      submitFailed: 'Submit failed',
      deleteFailed: 'Delete failed',
      uploadTitle: 'TXT Upload',
      uploadModeChapter: 'Chapter Upload',
      uploadModeFull: 'Whole Book Upload',
      chooseFile: 'Choose TXT File',
      chapterIndex: 'Target Chapter Index (optional)',
      chapterTitle: 'Chapter Title (optional)',
      replaceWhole: 'Replace existing chapters',
      uploadButton: 'Upload and Parse',
      uploading: 'Uploading...',
      selectTxtFirst: 'Please select a TXT file first.',
      uploadCreatedChapter: 'Chapter uploaded: #{index} {title}',
      uploadFullDone: 'Whole book uploaded: {count} chapters parsed.',
      uploadFailed: 'Upload failed',
      fullFormatTitle: 'Whole-book TXT format (works-aligned)',
      fullFormatHint1: 'Use UTF-8 encoded `.txt` files only.',
      fullFormatHint2: 'Use one chapter title per line, matching either format:',
      fullFormatHint3: '`第1章 山边小村` or `Chapter 1: A Village by the Mountain`',
      fullFormatHint4: 'Put chapter body below each title (blank-line paragraphs recommended).'
    },
    admin: {
      title: 'Admin Console',
      refresh: 'Refresh',
      pendingBooks: 'Pending Books',
      noPending: 'No pending books',
      reviewComment: 'Review comment (optional)',
      approve: 'Approve',
      reject: 'Reject',
      userRoleMgmt: 'User Role Management',
      noUsers: 'No users',
      loadFailed: 'Load failed',
      reviewFailed: 'Review failed',
      roleFailed: 'Role update failed'
    },
    ranking: {
      title: 'Ranking',
      week: 'Last 7 Days',
      all: 'All Time',
      loadFailed: 'Load failed',
      favorites: 'Favorites',
      views: 'Views'
    },
    category: {
      title: 'Category Books',
      backToLibrary: 'Back to Library',
      idLabel: 'Category ID',
      noBooks: 'No books in this category',
      loadFailed: 'Load failed'
    },
    toc: {
      backReader: 'Back to Reader',
      title: 'Table of Contents - Book {id}',
      searchPlaceholder: 'Search chapter titles (number supported, e.g. 12)',
      totalChapters: '{count} chapters',
      chapterLabel: 'Chapter {id}',
      empty: 'No matching chapters',
      chapterCountZero: 'Chapter count is 0',
      unknownError: 'Unknown error',
      loadFailed: 'Failed to load'
    },
    reader: {
      back: 'Back',
      title: 'Reader - {bookTitle}',
      bookId: 'Book ID',
      chapterProgress: 'Chapter: {current}/{total}',
      estimatedProgress: 'Estimated Progress: {percent}%',
      prev: 'Prev',
      next: 'Next',
      toc: 'TOC',
      chapterOption: 'Chapter {id}',
      fontSize: 'Font Size',
      lineHeight: 'Line Height',
      theme: 'Theme',
      light: 'Light',
      sepia: 'Sepia',
      dark: 'Dark',
      startAuto: 'Start Auto Scroll',
      pauseAuto: 'Pause Auto Scroll',
      speed: 'Speed',
      autoHint: 'Auto scrolling pauses at chapter end.',
      loadFailed: 'Failed to load:',
      retry: 'Retry',
      chapterTitle: 'Chapter {id} - {title}',
      unknownError: 'Unknown error',
      chapterCountFailed: 'Failed to fetch chapter count',
      demoBook: 'Book {id}'
    }
  },
  zh: {
    app: {
      language: '语言',
      english: '英文',
      chinese: '中文'
    },
    common: {
      loading: '加载中...',
      retry: '重试',
      uncategorized: '未分类',
      noIntro: '暂无简介',
      save: '保存',
      edit: '编辑',
      search: '搜索',
      submit: '提交',
      failed: '失败'
    },
    book: {
      status: {
        serializing: '连载中',
        finished: '完结'
      }
    },
    home: {
      library: '书库',
      ranking: '排行榜',
      profile: '个人中心',
      publish: '发布作品',
      admin: '管理后台',
      login: '登录',
      latest: '最新上架',
      latestHint: '仅展示已审核通过作品',
      startReading: '开始阅读',
      sameCategory: '同分类',
      loadFailed: '加载失败'
    },
    books: {
      placeholderKeyword: '搜索书名/作者',
      placeholderAuthor: '作者',
      placeholderCategoryId: '分类ID',
      ranking: '排行榜',
      empty: '没有找到相关书籍',
      loadFailed: '加载失败：',
      views: '浏览',
      favorites: '收藏',
      score: '评分',
      addFavorite: '收藏',
      removeFavorite: '取消收藏',
      loginToFavorite: '请先登录后再收藏',
      unknownError: '未知错误'
    },
    login: {
      title: '登录',
      email: '邮箱',
      password: '密码',
      passwordHint: '至少 6 位',
      submit: '登录',
      noAccount: '没有账号？',
      goRegister: '去注册',
      failed: '登录失败'
    },
    register: {
      title: '注册',
      email: '邮箱',
      password: '密码',
      passwordHint: '至少 6 位',
      role: '角色',
      reader: '读者',
      author: '作者',
      submit: '注册并登录',
      hasAccount: '已有账号？',
      goLogin: '去登录',
      failed: '注册失败'
    },
    profile: {
      title: '个人中心',
      profileInfo: '个人资料',
      nickname: '昵称',
      avatar: '头像 URL',
      bio: '个人简介',
      saveProfile: '保存资料',
      saved: '已保存',
      saveFailed: '保存失败',
      myPublished: '我的发布',
      noPublished: '暂无发布作品',
      myFavorites: '我的收藏',
      noFavorites: '暂无收藏'
    },
    author: {
      createTitle: '发布作品',
      editTitle: '编辑作品',
      backToProfile: '返回个人中心',
      title: '书名',
      authorName: '作者名',
      coverUrl: '封面 URL',
      category: '分类（名称）',
      status: '连载状态',
      serializing: '连载中',
      finished: '完结',
      wordCount: '字数',
      intro: '简介',
      submitReview: '提交审核',
      saveEdit: '保存修改',
      deleteBook: '删除作品',
      saveSuccess: '保存成功，作品状态已重置为待审（作者修改后）。',
      createSuccess: '创建成功，请继续上传 TXT 内容。',
      submitFailed: '提交失败',
      deleteFailed: '删除失败',
      uploadTitle: 'TXT 上传',
      uploadModeChapter: '章节上传',
      uploadModeFull: '整本上传',
      chooseFile: '选择 TXT 文件',
      chapterIndex: '目标章节序号（可选）',
      chapterTitle: '章节标题（可选）',
      replaceWhole: '覆盖现有章节',
      uploadButton: '上传并解析',
      uploading: '上传中...',
      selectTxtFirst: '请先选择 TXT 文件。',
      uploadCreatedChapter: '章节上传成功：第 {index} 章 {title}',
      uploadFullDone: '整本上传成功：共解析 {count} 章。',
      uploadFailed: '上传失败',
      fullFormatTitle: '整本上传格式说明（与 works 样例统一）',
      fullFormatHint1: '仅支持 UTF-8 编码的 `.txt` 文件。',
      fullFormatHint2: '每章标题单独占一行，且需符合以下任一格式：',
      fullFormatHint3: '`第1章 山边小村` 或 `Chapter 1: A Village by the Mountain`',
      fullFormatHint4: '章节正文写在标题下方（建议段落间空一行）。'
    },
    admin: {
      title: '管理员后台',
      refresh: '刷新',
      pendingBooks: '待审核作品',
      noPending: '暂无待审作品',
      reviewComment: '审核意见（可选）',
      approve: '通过',
      reject: '驳回',
      userRoleMgmt: '用户角色管理',
      noUsers: '暂无用户',
      loadFailed: '加载失败',
      reviewFailed: '审核失败',
      roleFailed: '更新角色失败'
    },
    ranking: {
      title: '排行榜',
      week: '近 7 天',
      all: '全部',
      loadFailed: '加载失败',
      favorites: '收藏',
      views: '浏览'
    },
    category: {
      title: '分类作品',
      backToLibrary: '返回书库',
      idLabel: '分类 ID',
      noBooks: '该分类暂无作品',
      loadFailed: '加载失败'
    },
    toc: {
      backReader: '← 返回阅读',
      title: '目录 - 书籍 {id}',
      searchPlaceholder: '搜索章节标题（支持数字：如 12）',
      totalChapters: '共 {count} 章',
      chapterLabel: '第 {id} 章',
      empty: '没有匹配的章节',
      chapterCountZero: '章节数为 0',
      unknownError: '未知错误',
      loadFailed: '加载失败'
    },
    reader: {
      back: '← 返回',
      title: '阅读器 — {bookTitle}',
      bookId: '书籍 ID',
      chapterProgress: '章节：{current}/{total}',
      estimatedProgress: '进度估计：{percent}%',
      prev: '上一章',
      next: '下一章',
      toc: '目录',
      chapterOption: '第 {id} 章',
      fontSize: '字号',
      lineHeight: '行距',
      theme: '主题',
      light: '亮',
      sepia: '仿纸',
      dark: '暗',
      startAuto: '开始自动翻页',
      pauseAuto: '暂停自动翻页',
      speed: '速度',
      autoHint: '到达章节底部会自动暂停。',
      loadFailed: '加载失败：',
      retry: '重试',
      chapterTitle: '第 {id} 章 · {title}',
      unknownError: '未知错误',
      chapterCountFailed: '获取章节数失败',
      demoBook: '示例书 {id}'
    }
  }
}

const locale = ref<Locale>(readLocale())

function readLocale(): Locale {
  const value = localStorage.getItem(LOCALE_KEY)
  return value === 'zh' ? 'zh' : 'en'
}

watch(
  locale,
  (value) => {
    localStorage.setItem(LOCALE_KEY, value)
    document.documentElement.lang = value === 'zh' ? 'zh-CN' : 'en'
  },
  { immediate: true }
)

function getNestedValue(source: Messages, key: string): string {
  let current: string | Messages | undefined = source
  for (const segment of key.split('.')) {
    if (!current || typeof current === 'string') {
      current = undefined
      break
    }
    current = current[segment]
  }
  const result = current
  return typeof result === 'string' ? result : key
}

function format(template: string, params?: Record<string, string | number>) {
  if (!params) return template
  return template.replace(/\{(\w+)\}/g, (_, key) => String(params[key] ?? `{${key}}`))
}

export function useI18n() {
  const t = (key: string, params?: Record<string, string | number>) => {
    const dict = messages[locale.value]
    return format(getNestedValue(dict, key), params)
  }

  const setLocale = (value: Locale) => {
    locale.value = value
  }

  return {
    locale,
    setLocale,
    t
  }
}
