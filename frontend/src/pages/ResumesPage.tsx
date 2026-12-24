import { ResumeWorkspace } from '@/components/resumes/ResumeWorkspace'
import { PageHeader } from '@/components/workspace/PageHeader'
import { ModuleGuide } from '@/components/workspace/ModuleGuide'
import { LoadError } from '@/components/workspace/LoadError'
/**
 * Resumes page.
 *
 * Upload: uses real /resumes/upload endpoint (multipart/form-data).
 * PDF bytes are stored by the backend in PostgreSQL; storage credentials and
 * the optional Gemini key are never exposed to the browser.
 *
 * The drag-drop zone validates PDF-only + 5MB max client-side before
 * sending (matching the backend constraint) so the user sees an inline
 * error rather than a network failure.
 */
import { useState, useRef } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import axios from 'axios'
import { Upload, FileText, ExternalLink } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { EmptyState } from '@/components/shared/EmptyState'
import { JobMatchDialog } from '@/components/resumes/JobMatchDialog'
import { JobMatchResultsDialog } from '@/components/resumes/JobMatchResultsDialog'
import { resumesApi, type JobMatchAnalysis, type ResumePublic } from '@/api/resumes'

const MAX_SIZE = 5 * 1024 * 1024 // 5MB

const uploadSchema = z.object({
  version_label: z.string().min(1, 'Label is required').max(80),
})
type UploadForm = z.infer<typeof uploadSchema>

export default function ResumesPage() {
  const qc = useQueryClient()
  const [uploadOpen, setUploadOpen] = useState(false)
  const [pdfUrl, setPdfUrl] = useState<string | null>(null)
  const [pdfLoading, setPdfLoading] = useState(false)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [fileError, setFileError] = useState<string | null>(null)
  const dropRef = useRef<HTMLDivElement>(null)
  const [dragging, setDragging] = useState(false)
  const [matchResume, setMatchResume] = useState<ResumePublic | null>(null)
  const [matchResult, setMatchResult] = useState<JobMatchAnalysis | null>(null)

  // Revoke the blob URL when the modal closes to free memory
  const closePdf = () => {
    if (pdfUrl) URL.revokeObjectURL(pdfUrl)
    setPdfUrl(null)
  }

  const openPdf = async (resumeId: string) => {
    setPdfLoading(true)
    try {
      const blobUrl = await resumesApi.fetchPdfBlobUrl(resumeId)
      setPdfUrl(blobUrl)
    } catch {
      toast.error('Failed to load PDF')
    } finally {
      setPdfLoading(false)
    }
  }

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['resumes'],
    queryFn: resumesApi.list,
  })

  const { register, handleSubmit, reset, formState: { errors } } = useForm<UploadForm>({
    resolver: zodResolver(uploadSchema),
  })

  const uploadMutation = useMutation({
    mutationFn: ({ file, label }: { file: File; label: string }) =>
      resumesApi.upload(file, label),
    onSuccess: resume => {
      toast.success('Resume uploaded — add a job description to check your match')
      qc.invalidateQueries({ queryKey: ['resumes'] })
      setUploadOpen(false)
      setSelectedFile(null)
      reset()
      setMatchResume(resume)
    },
    onError: (err) => {
      if (axios.isAxiosError(err)) {
        toast.error(err.response?.data?.detail ?? 'Upload failed')
      } else {
        toast.error('Upload failed')
      }
    },
  })

  const activateMutation = useMutation({
    mutationFn: (id: string) => resumesApi.activate(id),
    onSuccess: () => {
      toast.success('Resume set as active')
      qc.invalidateQueries({ queryKey: ['resumes'] })
    },
    onError: () => toast.error('Failed to activate resume'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => resumesApi.delete(id),
    onSuccess: () => {
      toast.success('Resume deleted')
      qc.invalidateQueries({ queryKey: ['resumes'] })
    },
    onError: () => toast.error('Failed to delete resume'),
  })

  const historyMutation = useMutation({
    mutationFn: (resumeId: string) => resumesApi.listJobMatches(resumeId),
    onSuccess: data => {
      if (data.items.length === 0) {
        toast.info('No previous job match analyses for this resume')
        return
      }
      setMatchResult(data.items[0])
    },
    onError: () => toast.error('Could not load the latest job match'),
  })

  const validateAndSetFile = (file: File) => {
    if (file.type !== 'application/pdf') {
      setFileError('Only PDF files are accepted')
      setSelectedFile(null)
      return
    }
    if (file.size > MAX_SIZE) {
      setFileError('File must be under 5MB')
      setSelectedFile(null)
      return
    }
    setFileError(null)
    setSelectedFile(file)
  }

  const onSubmit = (form: UploadForm) => {
    if (!selectedFile) { setFileError('Please select a PDF file'); return }
    uploadMutation.mutate({ file: selectedFile, label: form.version_label })
  }

  return (
    <div className="space-y-5">
      <PageHeader title="Resume studio" description="Keep your versions organized and tailor them to each role." action={<Button size="sm" onClick={() => setUploadOpen(true)}><Upload size={16}/>Upload resume</Button>} />
      <ModuleGuide steps={[{"title": "Upload a version", "detail": "Add a PDF up to 5 MB and give it a clear label."}, {"title": "Compare with a role", "detail": "Paste a job description to see relevant strengths and missing evidence."}, {"title": "Make a preparation plan", "detail": "Turn analysis gaps into tasks and attach the resume to an application."}]} />

      {isError ? <LoadError name="resume studio" retry={() => void refetch()} /> : isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-40 rounded-xl" />)}
        </div>
      ) : data?.items.length === 0 ? (
        <EmptyState
          icon={<FileText className="h-12 w-12" />}
          title="No resumes uploaded yet"
          description="Upload your first resume to start tracking readiness and keywords."
          actionLabel="Upload Resume"
          onAction={() => setUploadOpen(true)}
        />
      ) : (
        <ResumeWorkspace items={data?.items ?? []} onPreview={openPdf} onAnalyze={setMatchResume}
          onHistory={id => historyMutation.mutate(id)} onActivate={id => activateMutation.mutate(id)}
          onDelete={id => deleteMutation.mutateAsync(id)} previewPending={pdfLoading}
          historyPending={historyMutation.isPending} activatePending={activateMutation.isPending} deletePending={deleteMutation.isPending} />
      )}

      {/* PDF viewer dialog */}
      <Dialog open={!!pdfUrl} onOpenChange={v => { if (!v) closePdf() }}>
        <DialogContent className="max-w-4xl w-full h-[90vh] flex flex-col p-0">
          <DialogHeader className="px-4 pt-4 pb-2 flex flex-row items-center justify-between">
            <DialogTitle className="text-sm">Resume Preview</DialogTitle>
            <a
              href={pdfUrl ?? ''}
              download="resume.pdf"
              className="flex items-center gap-1 text-xs text-[var(--accent)] hover:underline"
            >
              <ExternalLink className="h-3 w-3" /> Download
            </a>
          </DialogHeader>
          <div className="flex-1 px-4 pb-4">
            <iframe
              src={pdfUrl ?? ''}
              title="Resume Preview"
              className="w-full h-full rounded border border-[var(--border)]"
            />
          </div>
        </DialogContent>
      </Dialog>

      <JobMatchDialog
        resume={matchResume}
        open={!!matchResume}
        onOpenChange={open => { if (!open) setMatchResume(null) }}
        onAnalyzed={analysis => {
          setMatchResult(analysis)
          qc.invalidateQueries({ queryKey: ['resumes'] })
          qc.refetchQueries({ queryKey: ['resumes'] })
          toast.success(`Job match analysis complete: ${analysis.overall_score}%`)
        }}
      />

      <JobMatchResultsDialog
        analysis={matchResult}
        open={!!matchResult}
        onOpenChange={open => { if (!open) setMatchResult(null) }}
      />

      {/* Upload dialog */}
      <Dialog open={uploadOpen} onOpenChange={v => { if (!v) { setUploadOpen(false); setSelectedFile(null); setFileError(null); reset() } }}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Upload Resume</DialogTitle></DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 pt-2">
            {/* Drag-drop zone */}
            <div
              ref={dropRef}
              className={`border-2 border-dashed rounded-xl p-6 text-center transition-colors cursor-pointer ${
                dragging ? 'border-[var(--accent)] bg-[var(--accent)]/5' : 'border-[var(--border)]'
              }`}
              onDragOver={e => { e.preventDefault(); setDragging(true) }}
              onDragLeave={() => setDragging(false)}
              onDrop={e => {
                e.preventDefault()
                setDragging(false)
                const file = e.dataTransfer.files[0]
                if (file) validateAndSetFile(file)
              }}
              onClick={() => document.getElementById('resume-file-input')?.click()}
            >
              <input
                id="resume-file-input"
                type="file"
                accept="application/pdf"
                className="hidden"
                onChange={e => {
                  const file = e.target.files?.[0]
                  if (file) validateAndSetFile(file)
                }}
              />
              <Upload className="h-6 w-6 text-[var(--text-muted)] mx-auto mb-2" />
              {selectedFile ? (
                <p className="text-sm text-[var(--text-primary)]">{selectedFile.name}</p>
              ) : (
                <p className="text-sm text-[var(--text-muted)]">
                  Drop PDF here or click to browse
                  <br />
                  <span className="text-xs">PDF only · Max 5MB</span>
                </p>
              )}
            </div>
            {fileError && <p className="text-xs text-[var(--danger)]">{fileError}</p>}

            <div className="space-y-1.5">
              <Label htmlFor="version_label">Version label</Label>
              <Input
                id="version_label"
                placeholder="e.g. Software Engineer v3"
                {...register('version_label')}
                aria-invalid={!!errors.version_label}
              />
              {errors.version_label && <p className="text-xs text-[var(--danger)]">{errors.version_label.message}</p>}
            </div>
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => { setUploadOpen(false); setSelectedFile(null); setFileError(null); reset() }}>
                Cancel
              </Button>
              <Button type="submit" disabled={uploadMutation.isPending}>
                {uploadMutation.isPending ? 'Uploading…' : 'Upload'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
