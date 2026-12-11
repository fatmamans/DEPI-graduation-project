import { Outlet } from 'react-router-dom';
import { PlanProvider } from '../../context/PlanContext.jsx';

export default function CreateLayout() {
  return <PlanProvider><div className="nf-create"><Outlet /></div></PlanProvider>;
}
