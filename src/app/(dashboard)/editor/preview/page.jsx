import DesignPreview from '@/features/editor/components/design-preview'
import { Suspense } from 'react'

const Preview = () => {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <DesignPreview />
    </Suspense>
  )
}

export default Preview