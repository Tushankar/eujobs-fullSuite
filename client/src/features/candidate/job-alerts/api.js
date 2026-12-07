import { api } from '@/app/api.js'

/*
 * Job alerts (§3.6): the list (readable after a lapse, with `planPaused`, M-119, P7-Q2), create, edit, pause and
 * resume (PATCH `active`) and delete. The country is the header country when the alert is created (U35).
 * 2026-12-07: the list carries each alert's sending stats and a `summary`; `getJobAlertJobs` lists what an alert sent.
 */
export const jobAlertsApi = api.injectEndpoints({
  endpoints: (build) => ({
    getJobAlerts: build.query({ query: () => '/candidate/job-alerts', providesTags: ['JobAlerts'] }),
    getJobAlertJobs: build.query({ query: (id) => `/candidate/job-alerts/${id}/jobs`, providesTags: ['JobAlerts'] }),
    createJobAlert: build.mutation({ query: (body) => ({ url: '/candidate/job-alerts', method: 'POST', body }), invalidatesTags: ['JobAlerts'] }),
    updateJobAlert: build.mutation({
      query: ({ id, ...body }) => ({ url: `/candidate/job-alerts/${id}`, method: 'PATCH', body }),
      // The on/off switch moves at once; a failed save puts it back.
      async onQueryStarted({ id, active }, { dispatch, queryFulfilled }) {
        if (active === undefined) return
        const patch = dispatch(
          jobAlertsApi.util.updateQueryData('getJobAlerts', undefined, (draft) => {
            const alert = draft.items.find((item) => item.id === id)
            if (alert) Object.assign(alert, { active, pausedAt: active ? null : new Date().toISOString() })
          }),
        )
        queryFulfilled.catch(patch.undo)
      },
      invalidatesTags: ['JobAlerts'],
    }),
    deleteJobAlert: build.mutation({ query: (id) => ({ url: `/candidate/job-alerts/${id}`, method: 'DELETE' }), invalidatesTags: ['JobAlerts'] }),
  }),
})

export const { useGetJobAlertsQuery, useGetJobAlertJobsQuery, useCreateJobAlertMutation, useUpdateJobAlertMutation, useDeleteJobAlertMutation } = jobAlertsApi
