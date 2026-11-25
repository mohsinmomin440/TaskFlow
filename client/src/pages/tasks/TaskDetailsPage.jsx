import { ArrowLeft } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { TaskDetailContent } from '../../components/tasks/TaskDetailsDrawer';
import Button from '../../components/ui/Button';
import { Card, CardContent } from '../../components/ui/Card';

export default function TaskDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  return (
    <div className="space-y-4">
      <Button variant="ghost" size="sm" onClick={() => navigate(-1)}>
        <ArrowLeft className="h-4 w-4" />
        Back
      </Button>

      <Card>
        <CardContent className="pt-6">
          <TaskDetailContent taskId={id} onDeleted={() => navigate('/tasks', { replace: true })} />
        </CardContent>
      </Card>
    </div>
  );
}
