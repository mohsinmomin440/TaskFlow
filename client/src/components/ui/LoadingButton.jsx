import Button from './Button';
import Spinner from './Spinner';

export default function LoadingButton({ loading, loadingText, children, disabled, ...props }) {
  return (
    <Button disabled={disabled || loading} {...props}>
      {loading && <Spinner size="xs" className="border-current border-t-transparent" />}
      <span>{loading && loadingText ? loadingText : children}</span>
    </Button>
  );
}
