import CloseIcon from '@mui/icons-material/Close';
import {
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import { canCloseDialog, type AppDialogProps } from './AppDialog.ts';
import './AppDialog.css';

export function AppDialog({
  open,
  title,
  subtitle,
  children,
  actions,
  maxWidth = 'sm',
  fullScreenOnMobile = true,
  disableClose = false,
  onClose,
  ariaLabelledBy,
}: AppDialogProps) {
  const theme = useTheme();
  const isSmallScreen = useMediaQuery(theme.breakpoints.down('sm'));
  const fullScreen = fullScreenOnMobile && isSmallScreen;

  const handleClose = () => {
    if (canCloseDialog(disableClose)) {
      onClose();
    }
  };

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      maxWidth={maxWidth}
      fullWidth
      fullScreen={fullScreen}
      aria-labelledby={ariaLabelledBy}
    >
      <DialogTitle
        id={ariaLabelledBy}
        className={[
          'wtrack-app-dialog__title-row',
          fullScreen ? 'wtrack-app-dialog__title-row--fullscreen' : '',
        ]
          .filter(Boolean)
          .join(' ')}
      >
        <div>
          <Typography variant="h3" component="span">
            {title}
          </Typography>
          {subtitle ? (
            <Typography variant="body2" className="wtrack-app-dialog__subtitle">
              {subtitle}
            </Typography>
          ) : null}
        </div>
        <IconButton
          aria-label="Close dialog"
          onClick={handleClose}
          disabled={disableClose}
          edge="end"
        >
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent className="wtrack-app-dialog__content">{children}</DialogContent>

      {actions ? (
        <DialogActions
          className={[
            'wtrack-app-dialog__actions',
            fullScreen ? 'wtrack-app-dialog__actions--fullscreen' : '',
          ]
            .filter(Boolean)
            .join(' ')}
        >
          {actions}
        </DialogActions>
      ) : null}
    </Dialog>
  );
}
