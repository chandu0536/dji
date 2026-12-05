import Swal from 'sweetalert2';

export function alertSuccess(title, text = '') {
  return Swal.fire({
    icon: 'success',
    title,
    text,
    confirmButtonColor: '#4f46e5',
    timer: 2200,
    timerProgressBar: true,
  });
}

export function alertError(title, text = '') {
  return Swal.fire({
    icon: 'error',
    title,
    text,
    confirmButtonColor: '#dc2626',
  });
}

export async function alertConfirm(title, text = '', confirmText = 'Yes, Proceed') {
  const res = await Swal.fire({
    icon: 'warning',
    title,
    text,
    showCancelButton: true,
    confirmButtonColor: '#4f46e5',
    cancelButtonColor: '#64748b',
    confirmButtonText: confirmText,
    cancelButtonText: 'Cancel',
    reverseButtons: true,
  });
  return res.isConfirmed;
}
