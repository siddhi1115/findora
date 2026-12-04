import { Link } from 'react-router-dom'
import { ArrowLeft, ScanSearch } from 'lucide-react'
import Logo from '../components/Logo'

export default function NotFound() {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-navy-950 px-6 text-white">
      <div className="absolute inset-0 bg-mesh-navy" />
      <div className="absolute inset-0 bg-grid-light bg-[size:36px_36px] opacity-40" />
      <div className="relative text-center">
        <div className="mx-auto mb-8 w-fit"><Logo dark /></div>
        <p className="font-display text-[110px] font-extrabold leading-none text-aws-400">404</p>
        <h1 className="mt-3 font-display text-2xl font-extrabold">This lead went cold.</h1>
        <p className="mx-auto mt-2 max-w-sm text-sm font-medium leading-6 text-navy-200">
          The page you are looking for is not in the recovery network.
        </p>
        <Link to="/dashboard" className="btn-primary mt-7">
          <ArrowLeft size={15} /> Back to workspace
        </Link>
      </div>
    </div>
  )
}
