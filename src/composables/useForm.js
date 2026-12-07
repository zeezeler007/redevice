import { nextTick, reactive, ref, watch } from 'vue'

/**
 * Form state with client validation, API fieldErrors and a form-level error.
 *
 * const { values, errors, formError, submitting, handleSubmit } = useForm(
 *   { email: '', password: '' },
 *   { validate: (v) => ({ email: emailError(v.email) }), submit: (v) => auth.login(v) },
 * )
 *
 * On failure the first invalid field is focused. Editing a field clears its error.
 */
export function useForm(initial, { validate, submit }) {
  const values = reactive({ ...initial })
  const errors = ref({})
  const formError = ref('')
  const submitting = ref(false)

  let snapshot = { ...values }
  watch(
    values,
    () => {
      Object.keys(values).forEach((key) => {
        if (values[key] !== snapshot[key] && errors.value[key]) {
          const next = { ...errors.value }
          delete next[key]
          errors.value = next
        }
      })
      snapshot = { ...values }
    },
    // Sync so a value set in the same tick as submit can't wipe the new error.
    { deep: true, flush: 'sync' },
  )

  async function focusFirstError() {
    await nextTick()
    document.querySelector('[aria-invalid="true"]')?.focus()
  }

  async function handleSubmit() {
    formError.value = ''
    const clientErrors = Object.fromEntries(Object.entries(validate?.(values) || {}).filter(([, v]) => v))
    errors.value = clientErrors
    if (Object.keys(clientErrors).length) {
      focusFirstError()
      return undefined
    }
    submitting.value = true
    try {
      return await submit(values)
    } catch (err) {
      const fieldErrors = err?.fieldErrors || {}
      errors.value = fieldErrors
      // Field errors explain themselves; otherwise show the message above the form.
      if (!Object.keys(fieldErrors).length) formError.value = err?.message || 'Something went wrong. Please try again.'
      focusFirstError()
      return undefined
    } finally {
      submitting.value = false
    }
  }

  function reset(next = initial) {
    Object.assign(values, next)
    errors.value = {}
    formError.value = ''
  }

  return { values, errors, formError, submitting, handleSubmit, reset }
}
