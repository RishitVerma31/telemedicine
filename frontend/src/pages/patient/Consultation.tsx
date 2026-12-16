import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { io, Socket } from 'socket.io-client';
import {
  Container,
  Grid,
  Paper,
  Typography,
  Box,
  Button,
  IconButton,
  TextField,
  List,
  ListItem,
  Avatar,
  Chip,
  Alert,
  CircularProgress
} from '@mui/material';
import {
  Videocam,
  VideocamOff,
  Mic,
  MicOff,
  CallEnd,
  Chat,
  Send,
  ScreenShare,
  StopScreenShare
} from '@mui/icons-material';
import api from '../../services/api';
import { useAppSelector } from '../../hooks/useRedux';
import { Appointment } from '../../types';

interface ChatMessage {
  sender: string;
  message: string;
  timestamp: Date;
}

const RTC_CONFIG: RTCConfiguration = {
  iceServers: [
    { urls: import.meta.env.VITE_STUN_URL || 'stun:stun.l.google.com:19302' }
  ]
};

const Consultation: React.FC = () => {
  const { appointmentId } = useParams<{ appointmentId: string }>();
  const navigate = useNavigate();
  const { user } = useAppSelector((state) => state.auth);

  const [appointment, setAppointment] = useState<Appointment | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Video call states
  const [isVideoOn, setIsVideoOn] = useState(true);
  const [isAudioOn, setIsAudioOn] = useState(true);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [callStarted, setCallStarted] = useState(false);
  const [peerConnected, setPeerConnected] = useState(false);

  // Chat states
  const [showChat, setShowChat] = useState(false);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [newMessage, setNewMessage] = useState('');

  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const peerConnectionRef = useRef<RTCPeerConnection | null>(null);
  const socketRef = useRef<Socket | null>(null);
  const roomIdRef = useRef<string>(appointmentId || '');
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (appointmentId) {
      fetchAppointment();
    }
    return () => {
      cleanupCall();
    };
  }, [appointmentId]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  const cleanupCall = () => {
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => track.stop());
      localStreamRef.current = null;
    }
    if (peerConnectionRef.current) {
      peerConnectionRef.current.close();
      peerConnectionRef.current = null;
    }
    if (socketRef.current) {
      socketRef.current.emit('leave:consultation', { roomId: roomIdRef.current });
      socketRef.current.disconnect();
      socketRef.current = null;
    }
  };

  const fetchAppointment = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/appointments/${appointmentId}`);
      const apt: Appointment = response.data.data;
      setAppointment(apt);
      roomIdRef.current = apt.roomId || apt._id;
      setError('');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load appointment');
    } finally {
      setLoading(false);
    }
  };

  const createPeerConnection = (socket: Socket) => {
    const pc = new RTCPeerConnection(RTC_CONFIG);

    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => {
        pc.addTrack(track, localStreamRef.current!);
      });
    }

    pc.ontrack = (event) => {
      if (remoteVideoRef.current && event.streams[0]) {
        remoteVideoRef.current.srcObject = event.streams[0];
        setPeerConnected(true);
      }
    };

    pc.onicecandidate = (event) => {
      if (event.candidate) {
        socket.emit('webrtc:ice-candidate', {
          roomId: roomIdRef.current,
          candidate: event.candidate
        });
      }
    };

    peerConnectionRef.current = pc;
    return pc;
  };

  const initializeSignaling = () => {
    const token = localStorage.getItem('token');
    const socketUrl = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5001';
    const socket = io(socketUrl, {
      auth: { token }
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      socket.emit('join:consultation', { appointmentId });
    });

    socket.on('joined:consultation', ({ roomId }) => {
      roomIdRef.current = roomId;
    });

    socket.on('user:joined', async () => {
      const pc = peerConnectionRef.current || createPeerConnection(socket);
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      socket.emit('webrtc:offer', { roomId: roomIdRef.current, offer });
    });

    socket.on('webrtc:offer', async ({ offer }) => {
      const pc = peerConnectionRef.current || createPeerConnection(socket);
      await pc.setRemoteDescription(new RTCSessionDescription(offer));
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      socket.emit('webrtc:answer', { roomId: roomIdRef.current, answer });
    });

    socket.on('webrtc:answer', async ({ answer }) => {
      if (peerConnectionRef.current) {
        await peerConnectionRef.current.setRemoteDescription(new RTCSessionDescription(answer));
      }
    });

    socket.on('webrtc:ice-candidate', async ({ candidate }) => {
      if (peerConnectionRef.current && candidate) {
        await peerConnectionRef.current.addIceCandidate(new RTCIceCandidate(candidate));
      }
    });

    socket.on('chat:message', (data: { message: string; senderName?: string; timestamp: string }) => {
      setChatMessages((prev) => [
        ...prev,
        {
          sender: data.senderName || 'Participant',
          message: data.message,
          timestamp: new Date(data.timestamp)
        }
      ]);
    });

    socket.on('user:left', () => {
      setPeerConnected(false);
    });
  };

  const startCall = async () => {
    try {
      if (navigator.mediaDevices?.getUserMedia) {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: true
          });
          localStreamRef.current = stream;
          if (localVideoRef.current) {
            localVideoRef.current.srcObject = stream;
          }
        } catch {
          setError('Camera/microphone unavailable; joined consultation in chat-only mode.');
        }
      }

      setCallStarted(true);
      initializeSignaling();

      await api.patch(`/appointments/${appointmentId}/status`, { status: 'in_progress' });
      setAppointment((prev) => (prev ? { ...prev, status: 'in_progress' } : prev));
    } catch (err) {
      console.error('Error starting call:', err);
      setError('Failed to start consultation.');
    }
  };

  const endCall = async () => {
    cleanupCall();

    try {
      await api.patch(`/appointments/${appointmentId}/status`, { status: 'completed' });
    } catch (err) {
      console.error('Error updating appointment status:', err);
    }

    navigate(user?.role === 'doctor' ? '/dashboard' : '/patient/appointments');
  };

  const toggleVideo = () => {
    if (localStreamRef.current) {
      const videoTrack = localStreamRef.current.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.enabled = !videoTrack.enabled;
        setIsVideoOn(videoTrack.enabled);
      }
    }
  };

  const toggleAudio = () => {
    if (localStreamRef.current) {
      const audioTrack = localStreamRef.current.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
        setIsAudioOn(audioTrack.enabled);
      }
    }
  };

  const toggleScreenShare = async () => {
    try {
      if (!isScreenSharing) {
        const screenStream = await navigator.mediaDevices.getDisplayMedia({ video: true });
        const screenTrack = screenStream.getVideoTracks()[0];
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = screenStream;
        }
        screenTrack.onended = () => {
          setIsScreenSharing(false);
          if (localStreamRef.current && localVideoRef.current) {
            localVideoRef.current.srcObject = localStreamRef.current;
          }
        };
        setIsScreenSharing(true);
      } else {
        if (localStreamRef.current && localVideoRef.current) {
          localVideoRef.current.srcObject = localStreamRef.current;
        }
        setIsScreenSharing(false);
      }
    } catch (err) {
      console.error('Error sharing screen:', err);
    }
  };

  const sendMessage = () => {
    if (newMessage.trim()) {
      const message: ChatMessage = {
        sender: 'You',
        message: newMessage,
        timestamp: new Date()
      };
      setChatMessages((prev) => [...prev, message]);
      socketRef.current?.emit('chat:message', {
        roomId: roomIdRef.current,
        message: newMessage
      });
      setNewMessage('');
    }
  };

  if (loading) {
    return (
      <Container sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
        <CircularProgress />
      </Container>
    );
  }

  if (!appointment) {
    return (
      <Container sx={{ mt: 4 }}>
        <Alert severity="error">{error || 'Appointment not found'}</Alert>
        <Button onClick={() => navigate('/patient/appointments')} sx={{ mt: 2 }}>
          Back to Appointments
        </Button>
      </Container>
    );
  }

  const isDoctor = user?.role === 'doctor';
  const counterpartName = isDoctor
    ? appointment.patientName || appointment.patientId?.name || 'Patient'
    : `Dr. ${appointment.doctorId?.userId?.name || 'Doctor'}`;

  return (
    <Box sx={{ height: 'calc(100vh - 72px)', display: 'flex', flexDirection: 'column', bgcolor: '#1a1a1a' }}>
      {/* Header */}
      <Paper
        sx={{
          p: 2,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          borderRadius: 0
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Avatar src={isDoctor ? appointment.patientId?.avatar : appointment.doctorId?.userId?.avatar}>
            {counterpartName[0]?.toUpperCase() || 'C'}
          </Avatar>
          <Box>
            <Typography variant="h6">{counterpartName}</Typography>
            <Typography variant="body2" color="text.secondary">
              {isDoctor
                ? appointment.chiefComplaint || 'Video Consultation'
                : appointment.doctorId?.specializations?.join(', ') || 'General Physician'}
            </Typography>
          </Box>
        </Box>
        <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
          {peerConnected && <Chip label="Peer Connected" color="success" size="small" />}
          <Chip
            label={appointment.status.replace('_', ' ')}
            color={appointment.status === 'in_progress' ? 'success' : 'default'}
            sx={{ textTransform: 'capitalize' }}
          />
        </Box>
      </Paper>

      {error && (
        <Alert severity="warning" onClose={() => setError('')}>
          {error}
        </Alert>
      )}

      {/* Video Area */}
      <Box sx={{ flex: 1, position: 'relative', bgcolor: '#000', overflow: 'hidden' }}>
        <Grid container sx={{ height: '100%' }}>
          <Grid
            size={{ xs: showChat ? 9 : 12 }}
            sx={{
              height: '100%',
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              position: 'relative'
            }}
          >
            {/* Remote Video */}
            <video
              ref={remoteVideoRef}
              autoPlay
              playsInline
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover'
              }}
            />

            {/* Local Video - Picture in Picture */}
            <Box
              sx={{
                position: 'absolute',
                bottom: 20,
                right: 20,
                width: 240,
                height: 180,
                borderRadius: 2,
                overflow: 'hidden',
                border: '2px solid white',
                boxShadow: 3,
                bgcolor: '#222'
              }}
            >
              <video
                ref={localVideoRef}
                autoPlay
                playsInline
                muted
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  transform: 'scaleX(-1)'
                }}
              />
            </Box>

            {/* Waiting to join message */}
            {!callStarted && (
              <Box
                sx={{
                  position: 'absolute',
                  top: '50%',
                  left: '50%',
                  transform: 'translate(-50%, -50%)',
                  textAlign: 'center',
                  color: 'white'
                }}
              >
                <Typography variant="h5" gutterBottom>
                  Ready to join consultation?
                </Typography>
                <Button
                  variant="contained"
                  size="large"
                  startIcon={<Videocam />}
                  onClick={startCall}
                  sx={{ mt: 2 }}
                >
                  Join Now
                </Button>
              </Box>
            )}
          </Grid>

          {/* Chat Sidebar */}
          {showChat && (
            <Grid size={{ xs: 3 }} sx={{ bgcolor: 'background.paper', height: '100%' }}>
              <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
                <Typography variant="h6" sx={{ p: 2, borderBottom: 1, borderColor: 'divider' }}>
                  Chat
                </Typography>
                <List sx={{ flex: 1, overflow: 'auto', p: 2 }}>
                  {chatMessages.map((msg, index) => (
                    <ListItem key={index} sx={{ flexDirection: 'column', alignItems: 'flex-start' }}>
                      <Typography variant="caption" color="text.secondary">
                        {msg.sender}
                      </Typography>
                      <Paper sx={{ p: 1, mt: 0.5, bgcolor: 'primary.light', color: 'primary.contrastText' }}>
                        <Typography variant="body2">{msg.message}</Typography>
                      </Paper>
                    </ListItem>
                  ))}
                  <div ref={chatEndRef} />
                </List>
                <Box sx={{ p: 2, borderTop: 1, borderColor: 'divider' }}>
                  <TextField
                    fullWidth
                    size="small"
                    placeholder="Type a message..."
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
                    slotProps={{
                      input: {
                        endAdornment: (
                          <IconButton onClick={sendMessage} size="small">
                            <Send />
                          </IconButton>
                        )
                      }
                    }}
                  />
                </Box>
              </Box>
            </Grid>
          )}
        </Grid>
      </Box>

      {/* Controls */}
      <Paper
        sx={{
          p: 2,
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          gap: 2,
          borderRadius: 0
        }}
      >
        <IconButton
          onClick={toggleVideo}
          color={isVideoOn ? 'primary' : 'error'}
          sx={{ bgcolor: 'background.default' }}
          disabled={!callStarted}
        >
          {isVideoOn ? <Videocam /> : <VideocamOff />}
        </IconButton>

        <IconButton
          onClick={toggleAudio}
          color={isAudioOn ? 'primary' : 'error'}
          sx={{ bgcolor: 'background.default' }}
          disabled={!callStarted}
        >
          {isAudioOn ? <Mic /> : <MicOff />}
        </IconButton>

        <IconButton
          onClick={toggleScreenShare}
          color={isScreenSharing ? 'success' : 'default'}
          sx={{ bgcolor: 'background.default' }}
          disabled={!callStarted}
        >
          {isScreenSharing ? <StopScreenShare /> : <ScreenShare />}
        </IconButton>

        <IconButton
          onClick={() => setShowChat(!showChat)}
          color={showChat ? 'primary' : 'default'}
          sx={{ bgcolor: 'background.default' }}
        >
          <Chat />
        </IconButton>

        <Button
          variant="contained"
          color="error"
          startIcon={<CallEnd />}
          onClick={endCall}
          disabled={!callStarted}
          sx={{ ml: 2 }}
        >
          End Call
        </Button>
      </Paper>
    </Box>
  );
};

export default Consultation;
