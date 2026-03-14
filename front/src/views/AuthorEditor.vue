<template>
  <div class="author-editor">
    <header>
      <h1>{{ isEdit ? t('author.editTitle') : t('author.createTitle') }}</h1>
      <RouterLink to="/profile">{{ t('author.backToProfile') }}</RouterLink>
    </header>

    <form class="panel" @submit.prevent="submit">
      <label>{{ t('author.title') }}</label>
      <input v-model="form.title" required />

      <label>{{ t('author.authorName') }}</label>
      <input v-model="form.author" />

      <label>{{ t('author.coverUrl') }}</label>
      <input v-model="form.coverUrl" />

      <label>{{ t('author.category') }}</label>
      <input v-model="form.category" />

      <label>{{ t('author.status') }}</label>
      <select v-model="form.status">
        <option value="SERIALIZING">{{ t('author.serializing') }}</option>
        <option value="FINISHED">{{ t('author.finished') }}</option>
      </select>

      <label>{{ t('author.wordCount') }}</label>
      <input v-model.number="form.wordCount" type="number" min="0" />

      <label>{{ t('author.intro') }}</label>
      <textarea v-model="form.intro" rows="5"></textarea>

      <div class="actions">
        <button type="submit" :disabled="saving">{{ isEdit ? t('author.saveEdit') : t('author.submitReview') }}</button>
        <button v-if="isEdit" type="button" class="danger" @click="removeBook">{{ t('author.deleteBook') }}</button>
      </div>
      <p v-if="message" class="hint">{{ message }}</p>
    </form>

    <section class="panel upload-panel" v-if="isEdit">
      <h2>{{ t('author.uploadTitle') }}</h2>

      <div class="mode-tabs">
        <button
          type="button"
          :class="{ active: uploadMode === 'chapter' }"
          @click="uploadMode = 'chapter'"
        >
          {{ t('author.uploadModeChapter') }}
        </button>
        <button
          type="button"
          :class="{ active: uploadMode === 'full' }"
          @click="uploadMode = 'full'"
        >
          {{ t('author.uploadModeFull') }}
        </button>
      </div>

      <div class="format-hint" v-if="uploadMode === 'full'">
        <strong>{{ t('author.fullFormatTitle') }}</strong>
        <ul>
          <li>{{ t('author.fullFormatHint1') }}</li>
          <li>{{ t('author.fullFormatHint2') }}</li>
          <li>{{ t('author.fullFormatHint3') }}</li>
          <li>{{ t('author.fullFormatHint4') }}</li>
        </ul>
      </div>

      <label>{{ t('author.chooseFile') }}</label>
      <input type="file" accept=".txt,text/plain" @change="onFileChange" />

      <template v-if="uploadMode === 'chapter'">
        <label>{{ t('author.chapterIndex') }}</label>
        <input v-model="chapterIndexInput" type="number" min="0" />

        <label>{{ t('author.chapterTitle') }}</label>
        <input v-model="chapterTitleInput" />
      </template>

      <label v-else class="checkbox-row">
        <input type="checkbox" v-model="replaceWholeBook" />
        {{ t('author.replaceWhole') }}
      </label>

      <button type="button" class="upload-btn" :disabled="uploading" @click="uploadTxt">
        {{ uploading ? t('author.uploading') : t('author.uploadButton') }}
      </button>
      <p v-if="uploadMessage" class="hint">{{ uploadMessage }}</p>
    </section>
  </div>
</template>

<script lang="ts">
import { computed, defineComponent, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import {
  createBook,
  deleteBook,
  getBook,
  updateBook,
  uploadBookChapterTxt,
  uploadWholeBookTxt
} from '../services/books'
import { useI18n } from '../i18n'

export default defineComponent({
  name: 'AuthorEditorView',
  components: { RouterLink },
  setup() {
    const { t } = useI18n()
    const route = useRoute()
    const router = useRouter()
    const id = computed(() => Number(route.params.id))
    const isEdit = computed(() => Number.isFinite(id.value))
    const saving = ref(false)
    const message = ref('')

    const uploading = ref(false)
    const uploadMessage = ref('')
    const uploadMode = ref<'chapter' | 'full'>('chapter')
    const selectedFile = ref<File | null>(null)
    const chapterIndexInput = ref('')
    const chapterTitleInput = ref('')
    const replaceWholeBook = ref(true)

    const form = ref({
      title: '',
      author: '',
      coverUrl: '',
      category: '',
      status: 'SERIALIZING' as 'SERIALIZING' | 'FINISHED',
      wordCount: 0,
      intro: ''
    })

    const load = async () => {
      if (!isEdit.value) return
      const book = await getBook(id.value)
      form.value.title = book.title
      form.value.author = book.author
      form.value.coverUrl = book.coverUrl || ''
      form.value.category = book.category || ''
      form.value.status = book.status
      form.value.wordCount = book.wordCount
      form.value.intro = book.intro || ''
    }

    const submit = async () => {
      saving.value = true
      message.value = ''
      try {
        if (isEdit.value) {
          await updateBook(id.value, form.value)
          message.value = t('author.saveSuccess')
        } else {
          const created = await createBook(form.value)
          message.value = t('author.createSuccess')
          await router.push(`/author/edit/${created.id}`)
        }
      } catch (error) {
        message.value = error instanceof Error ? error.message : t('author.submitFailed')
      } finally {
        saving.value = false
      }
    }

    const removeBook = async () => {
      if (!isEdit.value) return
      saving.value = true
      message.value = ''
      try {
        await deleteBook(id.value)
        await router.push('/profile')
      } catch (error) {
        message.value = error instanceof Error ? error.message : t('author.deleteFailed')
      } finally {
        saving.value = false
      }
    }

    const onFileChange = (event: Event) => {
      const target = event.target as HTMLInputElement
      selectedFile.value = target.files?.[0] || null
    }

    const uploadTxt = async () => {
      if (!isEdit.value) return
      if (!selectedFile.value) {
        uploadMessage.value = t('author.selectTxtFirst')
        return
      }

      uploading.value = true
      uploadMessage.value = ''
      try {
        if (uploadMode.value === 'chapter') {
          const chapterIndex = chapterIndexInput.value.trim() === ''
            ? undefined
            : Number(chapterIndexInput.value)

          const result = await uploadBookChapterTxt(id.value, selectedFile.value, {
            chapterIndex: Number.isFinite(chapterIndex) ? chapterIndex : undefined,
            chapterTitle: chapterTitleInput.value.trim() || undefined
          })

          uploadMessage.value = t('author.uploadCreatedChapter', {
            index: result.chapterIndex + 1,
            title: result.title
          })
        } else {
          const result = await uploadWholeBookTxt(id.value, selectedFile.value, {
            replace: replaceWholeBook.value
          })
          uploadMessage.value = t('author.uploadFullDone', { count: result.chaptersCount })
        }

        await load()
      } catch (error) {
        uploadMessage.value = error instanceof Error ? error.message : t('author.uploadFailed')
      } finally {
        uploading.value = false
      }
    }

    onMounted(load)
    watch(id, () => {
      if (isEdit.value) load()
    })
    return {
      isEdit,
      form,
      saving,
      message,
      submit,
      removeBook,
      t,
      uploading,
      uploadMode,
      chapterIndexInput,
      chapterTitleInput,
      replaceWholeBook,
      uploadMessage,
      onFileChange,
      uploadTxt
    }
  }
})
</script>

<style scoped>
.author-editor {
  max-width: 920px;
  margin: 0 auto;
  padding: 20px;
  display: grid;
  gap: 14px;
}

header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  border: 1px solid var(--border-primary);
  border-radius: 18px;
  background: linear-gradient(135deg, var(--bg-secondary), var(--bg-tertiary));
  padding: 14px 16px;
}

header h1 {
  margin: 0;
}

.panel {
  border: 1px solid var(--border-primary);
  border-radius: 16px;
  background: var(--bg-card);
  padding: 16px;
  display: grid;
  gap: 8px;
}

label {
  color: var(--text-secondary);
  font-size: 13px;
}

input,
textarea,
select {
  padding: 10px 12px;
  border: 1px solid var(--border-primary);
  border-radius: 10px;
  background: var(--bg-secondary);
  color: var(--text-primary);
}

.actions {
  display: flex;
  gap: 10px;
  margin-top: 8px;
  flex-wrap: wrap;
}

button {
  padding: 8px 12px;
  border: none;
  border-radius: 10px;
  background: linear-gradient(135deg, var(--orchid), var(--orchid-dark));
  color: #fff;
  cursor: pointer;
}

button.danger {
  background: linear-gradient(135deg, #b91c1c, #dc2626);
}

.upload-panel h2 {
  margin: 0;
}

.mode-tabs {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.mode-tabs button {
  background: var(--bg-secondary);
  color: var(--text-primary);
  border: 1px solid var(--border-primary);
}

.mode-tabs button.active {
  background: linear-gradient(135deg, var(--orchid), var(--orchid-dark));
  border-color: var(--border-accent);
}

.format-hint {
  border: 1px solid var(--border-primary);
  background: var(--bg-secondary);
  border-radius: 10px;
  padding: 10px 12px;
  color: var(--text-secondary);
}

.format-hint ul {
  margin: 8px 0 0;
  padding-left: 18px;
}

.checkbox-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.checkbox-row input {
  width: 16px;
  height: 16px;
}

.upload-btn {
  width: fit-content;
}

.hint {
  margin: 0;
  color: var(--text-secondary);
}
</style>
