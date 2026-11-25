import Button from './Button';
import LoadingButton from './LoadingButton';
import Modal from './Modal';

export default function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title = 'Confirm action',
  description = 'Are you sure you want to proceed?',
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  variant = 'dangerSolid',
  loading = false,
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      size="sm"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={loading}>
            {cancelText}
          </Button>
          <LoadingButton variant={variant} loading={loading} onClick={onConfirm}>
            {confirmText}
          </LoadingButton>
        </>
      }
    >
      <p className="text-sm text-[#C5CAD6] leading-relaxed">{description}</p>
    </Modal>
  );
}
