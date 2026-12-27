<script setup lang="ts">
import { computed, ref, shallowRef, onMounted, onBeforeUnmount } from 'vue'
import { useRouter, onBeforeRouteLeave } from 'vue-router'
import {
  NavBar as VanNavBar,
  Form as VanForm,
  Field as VanField,
  Button as VanButton,
  Cell as VanCell,
  Loading as VanLoading,
  showNotify,
  showSuccessToast,
} from 'vant'
import MemberAvatar from '@/components/MemberAvatar.vue'
import MemberContactFields from '@/components/MemberContactFields.vue'
import { getProfile, saveProfile } from '@/api/profile'
import {
  getContact,
  getGenderOptions,
  emptyContact,
  type ContactInput,
  type GenderOption,
} from '@/api/contact'
import type { Member } from '@/api/auth'
import { useAuthStore } from '@/stores/auth'
import { avatarFileError } from '@/utils/member-profile'
import { getRequestErrorMessage } from '@/utils/request'
const auth = useAuthStore(),
  router = useRouter(),
  profile = ref<Member>(),
  nickname = ref(''),
  loading = ref(true),
  saving = ref(false),
  file = shallowRef<File>(),
  preview = ref(''),
  removeAvatar = ref(false),
  errorMessage = ref(''),
  fileError = ref(''),
  fileInput = ref<HTMLInputElement>()
const contact = ref<ContactInput>(emptyContact())
const contactVersion = ref(0)
const genderOptions = ref<GenderOption[]>([])
const ready = ref(false)
const avatarUrl = computed(
  () => preview.value || (removeAvatar.value ? '' : (profile.value?.avatarUrl ?? '')),
)
let disposed = false,
  generation = 0
function clearFile() {
  if (preview.value) {
    URL.revokeObjectURL(preview.value)
  }
  preview.value = ''
  file.value = undefined
  if (fileInput.value) {
    fileInput.value.value = ''
  }
}
async function load() {
  if (saving.value) {
    return
  }
  const current = ++generation,
    owner = auth.user?.id
  loading.value = true
  ready.value = false
  errorMessage.value = ''
  try {
    const [result, contactResult, genders] = await Promise.all([
      getProfile(),
      getContact(),
      getGenderOptions(),
    ])
    if (disposed || current !== generation) {
      return
    }
    if (!owner || result.id !== owner || auth.user?.id !== owner) {
      throw new Error('登录信息已变化，请刷新后重试')
    }
    profile.value = result
    nickname.value = result.nickname
    contact.value = {
      email: contactResult.email,
      phone: contactResult.phone,
      gender: contactResult.gender,
      birthday: contactResult.birthday,
      emailNotificationEnabled: contactResult.emailNotificationEnabled,
    }
    contactVersion.value = contactResult.contactVersion
    genderOptions.value = genders
    removeAvatar.value = false
    fileError.value = ''
    clearFile()
    auth.applyProfile(result, owner)
    ready.value = true
  } catch (error) {
    if (!disposed && current === generation) {
      errorMessage.value = getRequestErrorMessage(error)
      showNotify({ type: 'danger', message: errorMessage.value })
    }
  } finally {
    if (!disposed && current === generation) {
      loading.value = false
    }
  }
}
function chooseFile(event: Event) {
  const selected = (event.target as HTMLInputElement).files?.[0]
  if (!selected) {
    return
  }
  fileError.value = avatarFileError(selected)
  if (fileError.value) {
    if (fileInput.value) {
      fileInput.value.value = ''
    }
    showNotify({ type: 'danger', message: fileError.value })
    return
  }
  clearFile()
  file.value = selected
  preview.value = URL.createObjectURL(selected)
  removeAvatar.value = false
}
function resetAvatar() {
  clearFile()
  removeAvatar.value = true
  fileError.value = ''
}
async function submit() {
  if (saving.value || loading.value || !ready.value || !profile.value) {
    return
  }
  const owner = profile.value.id
  if (auth.user?.id !== owner) {
    showNotify({ type: 'danger', message: '登录信息已变化，请刷新后重试' })
    return
  }
  saving.value = true
  errorMessage.value = ''
  try {
    const result = await saveProfile({
      nickname: nickname.value,
      profileVersion: profile.value.profileVersion,
      file: file.value,
      removeAvatar: removeAvatar.value,
      contact: { ...contact.value, contactVersion: contactVersion.value },
    })
    if (disposed) {
      return
    }
    if (!auth.applyProfile(result, owner)) {
      throw new Error('登录信息或资料已变化，请刷新后重试')
    }
    clearFile()
    profile.value = result
    showSuccessToast('个人资料已保存')
    saving.value = false
    await router.replace('/profile')
  } catch (error) {
    if (!disposed) {
      errorMessage.value = getRequestErrorMessage(error)
      showNotify({ type: 'danger', message: errorMessage.value })
    }
  } finally {
    saving.value = false
  }
}
onMounted(load)
onBeforeUnmount(() => {
  disposed = true
  generation++
  clearFile()
})
onBeforeRouteLeave(() => {
  if (saving.value) {
    showNotify({ type: 'warning', message: '资料保存中，请稍候' })
    return false
  }
})
</script>
<template>
  <main class="mobile-page profile-editor">
    <VanNavBar
      title="编辑个人资料"
      left-text="取消"
      left-arrow
      @click-left="router.push('/profile')"
    />
    <section class="profile-editor-intro">
      <span class="eyebrow">YOUR SHIWU IDENTITY</span>
      <h1>让相遇，多一点熟悉。</h1>
      <p>头像、昵称与联系资料，在这里一起更新</p>
    </section>
    <div v-if="loading" class="profile-loading"><VanLoading /></div>
    <template v-else
      ><p v-if="errorMessage" class="form-error" role="alert">
        {{ errorMessage }}
        <button class="profile-retry" :disabled="saving" @click="load">重新加载资料</button>
      </p>
      <VanForm v-if="ready && profile" @submit="submit"
        ><section class="avatar-editor">
          <MemberAvatar :src="avatarUrl" :nickname="nickname" :size="100" />
          <div class="avatar-buttons">
            <VanButton
              size="small"
              round
              plain
              type="primary"
              :disabled="saving"
              @click="fileInput?.click()"
              >选择头像</VanButton
            ><VanButton
              v-if="avatarUrl"
              size="small"
              round
              plain
              :disabled="saving"
              @click="resetAvatar"
              >恢复默认</VanButton
            >
          </div>
          <input
            ref="fileInput"
            type="file"
            accept="image/jpeg,image/png"
            hidden
            :disabled="saving"
            aria-label="选择头像文件"
            @change="chooseFile"
          />
          <p class="avatar-tip">JPG / PNG · 不超过2MB · 保存后生效</p>
          <p v-if="fileError" class="avatar-error" role="alert">{{ fileError }}</p>
        </section>
        <VanCell title="会员编号" :value="profile.memberNo" /><VanField
          v-model="nickname"
          name="nickname"
          label="昵称"
          required
          maxlength="64"
          show-word-limit
          :disabled="saving"
          placeholder="填写你喜欢的称呼"
          :rules="[{ validator: () => nickname.trim().length > 0, message: '请填写昵称' }]"
        />
        <p class="profile-note">会员编号是固定的展示编号，昵称和头像可以随时更新</p>
        <MemberContactFields v-model="contact" :genders="genderOptions" :disabled="saving" />
        <p class="profile-note">邮箱用于接收发货与退款通知，可随时关闭邮件通知</p>
        <div class="form-actions">
          <VanButton native-type="submit" round block type="primary" :loading="saving"
            >保存资料</VanButton
          >
        </div></VanForm
      ></template
    >
  </main>
</template>
<style scoped>
.profile-editor-intro {
  padding: 30px 26px 10px;
}
.profile-editor-intro h1 {
  font-family: SimSun, serif;
  font-size: 25px;
  font-weight: 500;
  margin: 16px 0;
}
.profile-editor-intro p,
.avatar-tip,
.profile-note {
  color: #7e8d7b;
  font-size: 12px;
  line-height: 1.8;
}
.avatar-editor {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 24px;
}
.avatar-buttons {
  display: flex;
  gap: 12px;
  margin-top: 18px;
}
.avatar-error {
  color: #b23f43;
  font-size: 12px;
}
.profile-note {
  padding: 8px 24px;
}
.profile-loading {
  text-align: center;
  padding: 60px;
}
.profile-retry {
  border: 0;
  background: none;
  color: #496e53;
  text-decoration: underline;
}
</style>
