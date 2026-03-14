import { Suspense, useState , lazy} from 'react'
import Sidebar from './Sidebar';



const RemoteApp = lazy(() => import('remote/remote-app'));
function App() {
  const [count, setCount] = useState(0)

  return (
    <>
      <div>
<Sidebar/>
      <Suspense fallback={<div>Loading...</div>}>
        <RemoteApp />
      </Suspense>

        </div>

      

    </>
  )
}

export default App
