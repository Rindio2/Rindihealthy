"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import {
  Search,
  LogOut,
  RefreshCw,
  Phone,
  Mail,
  MapPin,
  Calendar,
  Package,
  CreditCard,
  CheckCircle2,
  Clock,
  Truck,
  XCircle,
  Eye,
  Trash2,
  User,
  Check,
  Copy,
  ExternalLink,
  Edit3,
  Sparkles,
  Flame,
  Plus,
  Layers,
  Save,
  AlertTriangle,
  ImagePlus,
  Upload,
} from "lucide-react";
import type { OrderRecord, OrderStatus, PaymentStatus } from "@/types/order";
import type { Product } from "@/types/catalog";
import { formatVnd } from "@/lib/utils/format";
import { useCatalogStore } from "@/stores/catalog-store";
import { useAuthStore } from "@/stores/auth-store";
import { LogoutConfirmModal } from "@/components/ui/LogoutConfirmModal";
import { activateFocusTrap } from "@/lib/utils/modal";
import { readApiResponse, requestErrorMessage } from "@/lib/http/api-response";

const statusConfig: Record<
  OrderStatus,
  { label: string; color: string; bg: string; icon: React.ComponentType<{ size?: number }> }
> = {
  PENDING: {
    label: "Chờ xử lý",
    color: "#D97706",
    bg: "#FEF3C7",
    icon: Clock,
  },
  CONFIRMED: {
    label: "Đã xác nhận",
    color: "#2563EB",
    bg: "#DBEAFE",
    icon: CheckCircle2,
  },
  PREPARING: {
    label: "Đang pha chế",
    color: "#C2410C",
    bg: "#FFEDD5",
    icon: Sparkles,
  },
  SHIPPING: {
    label: "Đang giao",
    color: "#7C3AED",
    bg: "#EDE9FE",
    icon: Truck,
  },
  COMPLETED: {
    label: "Hoàn tất",
    color: "#059669",
    bg: "#D1FAE5",
    icon: Check,
  },
  CANCELLED: {
    label: "Đã hủy",
    color: "#DC2626",
    bg: "#FEE2E2",
    icon: XCircle,
  },
};

const orderStatusOptions: Array<{ value: OrderStatus; label: string }> = [
  { value: "PENDING", label: "Chờ xử lý" },
  { value: "CONFIRMED", label: "Đã xác nhận" },
  { value: "PREPARING", label: "Đang pha chế" },
  { value: "SHIPPING", label: "Đang giao" },
  { value: "COMPLETED", label: "Hoàn tất" },
  { value: "CANCELLED", label: "Đã hủy" },
];

const allowedStatusTransitions: Record<OrderStatus, OrderStatus[]> = {
  PENDING: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["PREPARING", "CANCELLED"],
  PREPARING: ["SHIPPING", "CANCELLED"],
  SHIPPING: ["COMPLETED"],
  COMPLETED: [],
  CANCELLED: [],
};

const paymentStatusOptions: Array<{ value: PaymentStatus; label: string }> = [
  { value: "PENDING", label: "Chưa thanh toán" },
  { value: "PAID", label: "Đã thanh toán" },
  { value: "FAILED", label: "Thanh toán thất bại" },
  { value: "REFUNDED", label: "Đã hoàn tiền" },
];

const allowedPaymentTransitions: Record<PaymentStatus, PaymentStatus[]> = {
  PENDING: ["PAID", "FAILED"],
  PAID: ["REFUNDED"],
  FAILED: ["PENDING"],
  REFUNDED: [],
};

const allIngredientsList = [
  "Gừng tươi",
  "Nghệ tươi",
  "Chanh vàng",
  "Cam tươi",
  "Thơm (Dứa)",
  "Tiêu đen",
  "Mật ong",
  "Cần tây",
  "Bạc hà",
  "Củ dền",
  "Lá diếp cá",
  "Táo tươi",
  "Lá húng quế",
];

const DEFAULT_PRODUCT_IMAGE = "/og.jpg";
const DEFAULT_BOTTLE_PREVIEW = "/products/rindi-bottle-base.webp";
const PRODUCT_IMAGE_MAX_BYTES = 5 * 1024 * 1024;
const productImageTypes = new Set(["image/avif", "image/jpeg", "image/png", "image/webp"]);

function displayProductImage(imageUrl: string | undefined) {
  return imageUrl && imageUrl !== DEFAULT_PRODUCT_IMAGE
    ? imageUrl
    : DEFAULT_BOTTLE_PREVIEW;
}

type ProductImageUpload = {
  url: string;
  filename: string;
};

export function AdminDashboard({
  initialOrders = [],
}: {
  initialOrders?: OrderRecord[];
}) {
  const router = useRouter();
  const logoutUser = useAuthStore((state) => state.logout);
  const [activeTab, setActiveTab] = useState<"orders" | "recipes">("orders");
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);

  // Orders State
  const [orders, setOrders] = useState<OrderRecord[]>(initialOrders);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStatus, setSelectedStatus] = useState<string>("ALL");
  const [orderPage, setOrderPage] = useState(1);
  const [totalOrderCount, setTotalOrderCount] = useState(initialOrders.length);
  const [filteredOrderCount, setFilteredOrderCount] = useState(initialOrders.length);
  const [selectedOrder, setSelectedOrder] = useState<OrderRecord | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // Edit Order State
  const [editingOrder, setEditingOrder] = useState<OrderRecord | null>(null);
  const [editCustomerName, setEditCustomerName] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editLine1, setEditLine1] = useState("");
  const [editWard, setEditWard] = useState("");
  const [editDistrict, setEditDistrict] = useState("");
  const [editProvince, setEditProvince] = useState("");
  const [editNote, setEditNote] = useState("");
  const [editDeliveryDate, setEditDeliveryDate] = useState("");
  const [editStatus, setEditStatus] = useState<OrderStatus>("PENDING");
  const [editPaymentStatus, setEditPaymentStatus] = useState<PaymentStatus>("PENDING");
  const [savingOrder, setSavingOrder] = useState(false);

  // Recipes / Products State
  const [products, setProducts] = useState<Product[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [recipeModalOpen, setRecipeModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [formName, setFormName] = useState("");
  const [formSlug, setFormSlug] = useState("");
  const [formDescription, setFormDescription] = useState("");
  const [formBasePrice, setFormBasePrice] = useState(15000);
  const [formSpiceLevel, setFormSpiceLevel] = useState(3);
  const [formLiquidColor, setFormLiquidColor] = useState("#F59E0B");
  const [formIngredients, setFormIngredients] = useState<string[]>([]);
  const [formIsActive, setFormIsActive] = useState(true);
  const [formFeatured, setFormFeatured] = useState(false);
  const [formImageUrl, setFormImageUrl] = useState(DEFAULT_PRODUCT_IMAGE);
  const [formImageFile, setFormImageFile] = useState<File | null>(null);
  const [formImagePreview, setFormImagePreview] = useState(DEFAULT_BOTTLE_PREVIEW);
  const [savingProduct, setSavingProduct] = useState(false);
  const [productError, setProductError] = useState("");
  const adminModalRef = useRef<HTMLDivElement>(null);
  const adminModalCloseRef = useRef<HTMLButtonElement>(null);
  const productImageInputRef = useRef<HTMLInputElement>(null);
  const productImageObjectUrlRef = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      if (productImageObjectUrlRef.current) {
        URL.revokeObjectURL(productImageObjectUrlRef.current);
      }
    };
  }, []);

  const fetchOrders = useCallback(async (signal?: AbortSignal) => {
    try {
      setRefreshing(true);
      const query = new URLSearchParams({
        page: String(orderPage),
        pageSize: "25",
      });
      if (searchQuery.trim()) query.set("q", searchQuery.trim());
      if (selectedStatus !== "ALL") query.set("status", selectedStatus);
      const res = await fetch(`/api/admin/orders?${query.toString()}`, { signal });
      if (res.status === 401) {
        router.push("/admin/login");
        return;
      }
      const data = await res.json();
      if (data.ok && Array.isArray(data.data.orders)) {
        setOrders(data.data.orders);
        setTotalOrderCount(data.data.totalCount ?? data.data.orders.length);
        setFilteredOrderCount(data.data.filteredCount ?? data.data.orders.length);
      }
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) {
        // A manual refresh remains available for transient network failures.
      }
    } finally {
      if (!signal?.aborted) setRefreshing(false);
    }
  }, [orderPage, router, searchQuery, selectedStatus]);

  const fetchProducts = useCallback(async () => {
    try {
      setLoadingProducts(true);
      const res = await fetch("/api/admin/products");
      if (res.status === 401) {
        router.push("/admin/login");
        return;
      }
      const data = await res.json();
      if (data.ok && Array.isArray(data.data)) {
        setProducts(data.data);
      }
    } catch {
      // ignore
    } finally {
      setLoadingProducts(false);
    }
  }, [router]);

  useEffect(() => {
    const controller = new AbortController();
    const task = window.setTimeout(() => {
      void fetchOrders(controller.signal);
    }, 250);
    return () => {
      controller.abort();
      window.clearTimeout(task);
    };
  }, [fetchOrders]);

  const copyTimerRef = useRef<number | null>(null);
  const productsLoadedRef = useRef(false);

  useEffect(() => {
    if (activeTab !== "recipes" || productsLoadedRef.current) return;
    productsLoadedRef.current = true;
    const task = window.setTimeout(() => void fetchProducts(), 0);
    return () => window.clearTimeout(task);
  }, [activeTab, fetchProducts]);

  useEffect(
    () => () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    },
    [],
  );

  useEffect(() => {
    if (!editingOrder && !recipeModalOpen && !selectedOrder) return;
    const modal = adminModalRef.current;
    if (!modal) return;

    return activateFocusTrap({
      container: modal,
      initialFocus: adminModalCloseRef.current,
      onEscape: () => {
        setEditingOrder(null);
        setRecipeModalOpen(false);
        setSelectedOrder(null);
      },
    });
  }, [editingOrder, recipeModalOpen, selectedOrder]);

  async function handleLogout() {
    try {
      await Promise.allSettled([
        fetch("/api/admin/logout", { method: "POST" }),
        logoutUser(),
      ]);
      router.replace("/admin/login");
      router.refresh();
    } catch {
      router.replace("/admin/login");
    }
  }

  // Quick status update
  async function updateStatus(code: string, newStatus: OrderStatus) {
    try {
      const res = await fetch(`/api/admin/orders/${code}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: newStatus,
          paymentStatus: newStatus === "COMPLETED" ? "PAID" : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        alert(data.error?.message || "Không thể cập nhật trạng thái đơn.");
        return;
      }
      const updatedOrder: OrderRecord = data.data;
      if (updatedOrder) {
        setOrders((prev) =>
          prev.map((ord) =>
            ord.orderCode === code ? updatedOrder : ord,
          ),
        );
        if (selectedOrder?.orderCode === code) {
          setSelectedOrder(updatedOrder);
        }
      }
    } catch {
      alert("Không thể cập nhật trạng thái đơn.");
    }
  }

  // Open Edit Order Modal
  function openEditOrderModal(order: OrderRecord) {
    setEditingOrder(order);
    setEditCustomerName(order.customerName);
    setEditPhone(order.phone);
    setEditEmail(order.email);
    setEditLine1(order.shippingAddressSnapshot.line1);
    setEditWard(order.shippingAddressSnapshot.ward);
    setEditDistrict(order.shippingAddressSnapshot.district);
    setEditProvince(order.shippingAddressSnapshot.province);
    setEditNote(order.shippingAddressSnapshot.note || "");
    setEditDeliveryDate(order.deliveryDate.slice(0, 10));
    setEditStatus(order.status);
    setEditPaymentStatus(order.paymentStatus);
  }

  // Save Full Order Edits
  async function handleSaveOrderEdits(e: React.FormEvent) {
    e.preventDefault();
    if (!editingOrder) return;

    setSavingOrder(true);
    try {
      const updates = {
        customerName: editCustomerName,
        phone: editPhone,
        email: editEmail,
        shippingAddressSnapshot: {
          line1: editLine1,
          ward: editWard,
          district: editDistrict,
          province: editProvince,
          note: editNote,
        },
        deliveryDate: editDeliveryDate,
      };

      const res = await fetch(`/api/admin/orders/${editingOrder.orderCode}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        alert(data.error?.message || "Không thể lưu chỉnh sửa đơn hàng.");
        return;
      }

      let updatedRecord: OrderRecord = data.data;
      if (
        editStatus !== editingOrder.status ||
        editPaymentStatus !== editingOrder.paymentStatus
      ) {
        const statusRes = await fetch(
          `/api/admin/orders/${editingOrder.orderCode}`,
          {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              ...(editStatus !== editingOrder.status
                ? { status: editStatus }
                : {}),
              ...(editPaymentStatus !== editingOrder.paymentStatus
                ? { paymentStatus: editPaymentStatus }
                : {}),
            }),
          },
        );
        const statusData = await statusRes.json();
        if (!statusRes.ok || !statusData.ok) {
          setOrders((prev) =>
            prev.map((order) =>
              order.orderCode === updatedRecord.orderCode ? updatedRecord : order,
            ),
          );
          alert(
            statusData.error?.message ||
              "Thông tin khách hàng đã lưu nhưng trạng thái chưa cập nhật.",
          );
          return;
        }
        updatedRecord = statusData.data;
      }
      setOrders((prev) =>
        prev.map((o) =>
          o.orderCode === updatedRecord.orderCode ? updatedRecord : o,
        ),
      );
      if (selectedOrder?.orderCode === updatedRecord.orderCode) {
        setSelectedOrder(updatedRecord);
      }
      setEditingOrder(null);
    } catch {
      alert("Lỗi kết nối máy chủ khi lưu đơn hàng.");
    } finally {
      setSavingOrder(false);
    }
  }

  // Delete Order
  async function deleteOrder(code: string) {
    if (!confirm(`Bạn có chắc chắn muốn xóa đơn hàng ${code}?`)) return;
    try {
      const res = await fetch(`/api/admin/orders/${code}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (data.ok) {
        setOrders((prev) => prev.filter((ord) => ord.orderCode !== code));
        if (selectedOrder?.orderCode === code) {
          setSelectedOrder(null);
        }
      }
    } catch {
      alert("Không thể xóa đơn hàng.");
    }
  }

  // Open Recipe Modal (Create / Edit)
  function resetProductImage(imageUrl = DEFAULT_PRODUCT_IMAGE) {
    if (productImageObjectUrlRef.current) {
      URL.revokeObjectURL(productImageObjectUrlRef.current);
      productImageObjectUrlRef.current = null;
    }
    setFormImageFile(null);
    setFormImageUrl(imageUrl);
    setFormImagePreview(displayProductImage(imageUrl));
    if (productImageInputRef.current) productImageInputRef.current.value = "";
  }

  function closeRecipeModal() {
    resetProductImage();
    setRecipeModalOpen(false);
  }

  function handleProductImageChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!productImageTypes.has(file.type)) {
      setProductError("Chỉ hỗ trợ ảnh PNG, JPG, WEBP hoặc AVIF.");
      event.target.value = "";
      return;
    }
    if (file.size > PRODUCT_IMAGE_MAX_BYTES) {
      setProductError("Ảnh chai không được vượt quá 5 MB.");
      event.target.value = "";
      return;
    }
    if (productImageObjectUrlRef.current) {
      URL.revokeObjectURL(productImageObjectUrlRef.current);
    }
    const previewUrl = URL.createObjectURL(file);
    productImageObjectUrlRef.current = previewUrl;
    setFormImageFile(file);
    setFormImagePreview(previewUrl);
    setProductError("");
  }

  function openCreateRecipeModal() {
    setEditingProduct(null);
    setFormName("");
    setFormSlug("");
    setFormDescription("");
    setFormBasePrice(15000);
    setFormSpiceLevel(3);
    setFormLiquidColor("#F59E0B");
    setFormIngredients(["Gừng tươi", "Chanh vàng"]);
    setFormIsActive(true);
    setFormFeatured(false);
    resetProductImage();
    setProductError("");
    setRecipeModalOpen(true);
  }

  function openEditRecipeModal(product: Product) {
    setEditingProduct(product);
    setFormName(product.name);
    setFormSlug(product.slug);
    setFormDescription(product.description);
    setFormBasePrice(product.basePrice);
    setFormSpiceLevel(product.spiceLevel);
    setFormLiquidColor(product.liquidColor || "#F59E0B");
    setFormIngredients(product.ingredients || []);
    setFormIsActive(product.isActive);
    setFormFeatured(product.featured);
    resetProductImage(product.imageUrl || DEFAULT_PRODUCT_IMAGE);
    setProductError("");
    setRecipeModalOpen(true);
  }

  function toggleIngredientInForm(ingName: string) {
    setFormIngredients((prev) =>
      prev.includes(ingName)
        ? prev.filter((i) => i !== ingName)
        : [...prev, ingName],
    );
  }

  // Save Recipe (Create / Edit)
  async function handleSaveRecipe(e: React.FormEvent) {
    e.preventDefault();
    setSavingProduct(true);
    setProductError("");

    if (!formName.trim()) {
      setProductError("Vui lòng nhập tên công thức/sản phẩm.");
      setSavingProduct(false);
      return;
    }

    try {
      let imageUrl = formImageUrl;
      if (formImageFile) {
        const formData = new FormData();
        formData.append("image", formImageFile);
        const uploadResponse = await fetch("/api/admin/uploads/product-image", {
          method: "POST",
          body: formData,
        });
        const uploadResult = await readApiResponse<ProductImageUpload>(
          uploadResponse,
          "Không thể tải ảnh chai lên.",
        );
        if (!uploadResult.ok) {
          setProductError(uploadResult.error.message);
          return;
        }
        imageUrl = uploadResult.data.url;
        resetProductImage(imageUrl);
      }

      const payload = {
        name: formName.trim(),
        slug:
          formSlug.trim() ||
          formName
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-|-$/g, ""),
        description: formDescription.trim(),
        basePrice: Number(formBasePrice),
        spiceLevel: Number(formSpiceLevel),
        liquidColor: formLiquidColor,
        accent: formLiquidColor,
        ingredients: formIngredients,
        isActive: formIsActive,
        featured: formFeatured,
        imageUrl,
      };
      const productResponse = await fetch(
        editingProduct ? `/api/admin/products/${editingProduct.id}` : "/api/admin/products",
        {
          method: editingProduct ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      const productResult = await readApiResponse<Product>(
        productResponse,
        editingProduct ? "Không thể cập nhật công thức." : "Không thể tạo công thức mới.",
      );
      if (!productResult.ok) {
        setProductError(productResult.error.message);
        return;
      }

      setProducts((prev) =>
        editingProduct
          ? prev.map((product) =>
              product.id === editingProduct.id ? productResult.data : product,
            )
          : [productResult.data, ...prev],
      );

      // Sync customer catalog store
      void useCatalogStore.getState().fetchCatalog();
      closeRecipeModal();
    } catch {
      setProductError(requestErrorMessage());
    } finally {
      setSavingProduct(false);
    }
  }

  // Delete Recipe
  async function handleDeleteRecipe(id: string) {
    if (!confirm("Bạn có chắc muốn xoá công thức này?")) return;
    try {
      const res = await fetch(`/api/admin/products/${id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (data.ok) {
        setProducts((prev) => prev.filter((p) => p.id !== id));
        void useCatalogStore.getState().fetchCatalog();
      }
    } catch {
      alert("Không thể xoá công thức.");
    }
  }

  function copyToClipboard(text: string) {
    navigator.clipboard.writeText(text);
    setCopiedCode(text);
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setCopiedCode(null), 2000);
  }

  const filteredOrders = orders;
  const totalOrderPages = Math.max(1, Math.ceil(filteredOrderCount / 25));
  const firstVisibleOrder = filteredOrderCount === 0 ? 0 : (orderPage - 1) * 25 + 1;
  const lastVisibleOrder = Math.min(orderPage * 25, filteredOrderCount);

  // Calculate Metrics
  const totalRevenue = orders
    .filter((o) => o.status !== "CANCELLED")
    .reduce((sum, o) => sum + (o.totals.total || 0), 0);
  const pendingCount = orders.filter((o) => o.status === "PENDING").length;
  const shippingCount = orders.filter((o) => o.status === "SHIPPING").length;
  const completedCount = orders.filter((o) => o.status === "COMPLETED").length;

  return (
    <div className="admin-dashboard-layout">
      {/* Top Navbar */}
      <header className="admin-topbar">
        <div className="admin-brand">
          <Link
            href="/"
            className="admin-logo-link"
            aria-label="GINGER SPARK - Về trang chủ"
          >
            <span className="brand-mark">GS</span>
            <strong>GINGER SPARK</strong>
            <span className="admin-pill-tag">ADMIN PORTAL</span>
          </Link>
        </div>

        {/* Dashboard Main Tabs */}
        <div className="admin-nav-tabs">
          <button
            type="button"
            className={`admin-nav-tab-btn ${activeTab === "orders" ? "active" : ""}`}
            onClick={() => setActiveTab("orders")}
          >
            <Package size={17} />
            <span>Quản Lý Đơn Hàng ({orders.length})</span>
          </button>
          <button
            type="button"
            className={`admin-nav-tab-btn ${activeTab === "recipes" ? "active" : ""}`}
            onClick={() => setActiveTab("recipes")}
          >
            <Sparkles size={17} />
            <span>Công Thức Sản Phẩm ({products.length})</span>
          </button>
        </div>

        <div className="admin-top-actions">
          <button
            type="button"
            className="admin-action-btn"
            onClick={() => {
              void fetchOrders();
              void fetchProducts();
            }}
            disabled={refreshing || loadingProducts}
            title="Làm mới dữ liệu"
            aria-label="Làm mới dữ liệu"
          >
            <RefreshCw
              size={16}
              className={refreshing || loadingProducts ? "spin-animate" : ""}
            />
            <span>{refreshing ? "Đang tải..." : "Làm mới"}</span>
          </button>

          <Link
            href="/"
            className="admin-action-btn"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Xem website"
          >
            <ExternalLink size={16} />
            <span>Xem website</span>
          </Link>

          <button
            type="button"
            className="admin-logout-btn"
            onClick={() => setLogoutConfirmOpen(true)}
            aria-label="Đăng xuất"
          >
            <LogOut size={16} />
            <span>Đăng xuất</span>
          </button>
        </div>
      </header>

      <main className="admin-main-container">
        {/* ========================================================================= */}
        {/* TAB 1: ORDERS MANAGEMENT */}
        {/* ========================================================================= */}
        {activeTab === "orders" && (
          <>
            {/* Metric Cards Header */}
            <section className="admin-metrics-grid">
              <div className="metric-card metric-total">
                <div className="metric-icon">
                  <Package size={22} />
                </div>
                <div>
                  <span>Tổng đơn hàng</span>
                  <strong>{totalOrderCount}</strong>
                  <small>Tất cả các thời điểm</small>
                </div>
              </div>

              <div className="metric-card metric-pending">
                <div className="metric-icon">
                  <Clock size={22} />
                </div>
                <div>
                  <span>Chờ xử lý</span>
                  <strong>{pendingCount}</strong>
                  <small>Trên trang hiện tại</small>
                </div>
              </div>

              <div className="metric-card metric-shipping">
                <div className="metric-icon">
                  <Truck size={22} />
                </div>
                <div>
                  <span>Đang giao hàng</span>
                  <strong>{shippingCount}</strong>
                  <small>Trên trang hiện tại</small>
                </div>
              </div>

              <div className="metric-card metric-revenue">
                <div className="metric-icon">
                  <CreditCard size={22} />
                </div>
                <div>
                  <span>Doanh thu trên trang</span>
                  <strong>{formatVnd(totalRevenue)}</strong>
                  <small>{completedCount} đơn thành công</small>
                </div>
              </div>
            </section>

            {/* Filter & Search Bar */}
            <section className="admin-controls-card">
              <div className="admin-search-wrap">
                <Search size={18} />
                <input
                  type="text"
                  placeholder="Tìm theo tên, SĐT, email hoặc mã đơn..."
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setOrderPage(1);
                  }}
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery("");
                      setOrderPage(1);
                    }}
                    className="clear-search-btn"
                  >
                    ✕
                  </button>
                )}
              </div>

              <div className="admin-status-tabs">
                {[
                  { key: "ALL", label: `Tất cả (${totalOrderCount})` },
                  { key: "PENDING", label: "Chờ xử lý" },
                  {
                    key: "CONFIRMED",
                    label: "Đã xác nhận",
                  },
                  {
                    key: "PREPARING",
                    label: "Đang pha chế",
                  },
                  { key: "SHIPPING", label: "Đang giao" },
                  { key: "COMPLETED", label: "Hoàn tất" },
                  {
                    key: "CANCELLED",
                    label: "Đã hủy",
                  },
                ].map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    className={`status-tab-btn ${selectedStatus === tab.key ? "active" : ""}`}
                    onClick={() => {
                      setSelectedStatus(tab.key);
                      setOrderPage(1);
                    }}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </section>

            {/* Orders Table */}
            <section className="admin-table-container">
              {filteredOrders.length === 0 ? (
                <div className="admin-table-empty">
                  <Package size={48} strokeWidth={1} />
                  <h3>Không tìm thấy đơn hàng nào</h3>
                  <p>
                    {searchQuery || selectedStatus !== "ALL"
                      ? "Thử thay đổi từ khóa tìm kiếm hoặc bộ lọc trạng thái."
                      : "Chưa có đơn hàng nào trong hệ thống."}
                  </p>
                </div>
              ) : (
                <div className="table-responsive">
                  <table className="admin-orders-table">
                    <thead>
                      <tr>
                        <th>MÃ ĐƠN & NGÀY</th>
                        <th>KHÁCH HÀNG & LIÊN HỆ</th>
                        <th>ĐỊA CHỈ GIAO HÀNG</th>
                        <th>CÔNG THỨC & SẢN PHẨM</th>
                        <th>TỔNG TIỀN</th>
                        <th>TRẠNG THÁI</th>
                        <th>THAO TÁC</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredOrders.map((order) => {
                        const statusInfo =
                          statusConfig[order.status] || statusConfig.PENDING;
                        const address = order.shippingAddressSnapshot;

                        return (
                          <tr key={order.orderCode} className="order-row">
                            {/* 1. Code & Date */}
                            <td className="cell-order-code">
                              <div className="code-badge-group">
                                <span className="order-code-badge">
                                  {order.orderCode}
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    copyToClipboard(order.orderCode)
                                  }
                                  className="btn-copy-code"
                                  title="Sao chép mã đơn"
                                >
                                  {copiedCode === order.orderCode ? (
                                    <Check size={13} color="#059669" />
                                  ) : (
                                    <Copy size={13} />
                                  )}
                                </button>
                              </div>
                              <div className="order-date-text">
                                <Calendar size={13} />
                                <span>
                                  {new Date(order.createdAt).toLocaleDateString(
                                    "vi-VN",
                                    {
                                      hour: "2-digit",
                                      minute: "2-digit",
                                      day: "2-digit",
                                      month: "2-digit",
                                      year: "numeric",
                                    },
                                  )}
                                </span>
                              </div>
                            </td>

                            {/* 2. Customer */}
                            <td className="cell-customer">
                              <strong className="customer-name">
                                {order.customerName}
                              </strong>
                              <div className="customer-contact-links">
                                <a
                                  href={`tel:${order.phone}`}
                                  className="contact-link phone-link"
                                >
                                  <Phone size={13} />
                                  <span>{order.phone}</span>
                                </a>
                                {order.email && (
                                  <a
                                    href={`mailto:${order.email}`}
                                    className="contact-link email-link"
                                  >
                                    <Mail size={13} />
                                    <span>{order.email}</span>
                                  </a>
                                )}
                              </div>
                            </td>

                            {/* 3. Address */}
                            <td className="cell-address">
                              <div className="address-snippet">
                                <MapPin size={15} />
                                <span>
                                  {address.line1}
                                  {address.ward ? `, ${address.ward}` : ""}
                                  {address.district
                                    ? `, ${address.district}`
                                    : ""}
                                  {address.province
                                    ? `, ${address.province}`
                                    : ""}
                                </span>
                              </div>
                              {address.note && (
                                <div className="order-customer-note">
                                  <strong>Ghi chú:</strong> {address.note}
                                </div>
                              )}
                              <div className="delivery-schedule-tag">
                                <Calendar size={12} />
                                <span>
                                  Giao: {order.deliveryDate || "Sớm nhất"}
                                </span>
                              </div>
                            </td>

                            {/* 4. Items */}
                            <td className="cell-items">
                              {order.items.map((item, idx) => (
                                <div key={idx} className="item-summary-pill">
                                  <span
                                    className="item-color-dot"
                                    style={{
                                      background:
                                        item.liquidColor || "#EE9B00",
                                    }}
                                  />
                                  <div>
                                    <strong>
                                      {item.recipeName || item.productName}
                                    </strong>
                                    <small>
                                      {item.bottleCount} chai ·{" "}
                                      {item.quantity} gói
                                      {item.ingredientNames?.length
                                        ? ` · +${item.ingredientNames.join(", ")}`
                                        : ""}
                                    </small>
                                  </div>
                                </div>
                              ))}
                            </td>

                            {/* 5. Totals */}
                            <td className="cell-totals">
                              <strong className="order-total-amount">
                                {formatVnd(order.totals.total)}
                              </strong>
                              <div className="payment-method-tag">
                                <CreditCard size={12} />
                                <span>
                                  {order.paymentMethod === "BANK_TRANSFER"
                                    ? "Chuyển khoản"
                                    : "Tiền mặt (COD)"}
                                </span>
                              </div>
                              <span
                                className={`payment-status-badge ${order.paymentStatus === "PAID" ? "is-paid" : "is-unpaid"}`}
                              >
                                {paymentStatusOptions.find(
                                  ({ value }) => value === order.paymentStatus,
                                )?.label ?? "Chưa thanh toán"}
                              </span>
                            </td>

                            {/* 6. Status */}
                            <td className="cell-status">
                              <select
                                value={order.status}
                                onChange={(e) =>
                                  void updateStatus(
                                    order.orderCode,
                                    e.target.value as OrderStatus,
                                  )
                                }
                                className="order-status-select"
                                style={{
                                  color: statusInfo.color,
                                  backgroundColor: statusInfo.bg,
                                  borderColor: statusInfo.color,
                                }}
                              >
                                {orderStatusOptions
                                  .filter(
                                    ({ value }) =>
                                      value === order.status ||
                                      allowedStatusTransitions[
                                        order.status
                                      ].includes(value),
                                  )
                                  .map(({ value, label }) => (
                                    <option key={value} value={value}>
                                      {label}
                                    </option>
                                  ))}
                              </select>

                              {order.cancelReason && (
                                <div className="cancel-reason-pill" title={order.cancelReason}>
                                  <AlertTriangle size={12} />
                                  <span>Huỷ: {order.cancelReason}</span>
                                </div>
                              )}
                            </td>

                            {/* 7. Actions */}
                            <td className="cell-actions">
                              <button
                                type="button"
                                className="action-icon-btn edit-btn"
                                onClick={() => openEditOrderModal(order)}
                                title="Chỉnh sửa đơn hàng của khách"
                              >
                                <Edit3 size={16} />
                              </button>

                              <button
                                type="button"
                                className="action-icon-btn view-btn"
                                onClick={() => setSelectedOrder(order)}
                                title="Xem chi tiết đơn"
                              >
                                <Eye size={16} />
                              </button>

                              <button
                                type="button"
                                className="action-icon-btn delete-btn"
                                onClick={() => void deleteOrder(order.orderCode)}
                                title="Xóa đơn hàng"
                              >
                                <Trash2 size={16} />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
              {filteredOrderCount > 0 && (
                <nav className="admin-pagination" aria-label="Phân trang đơn hàng">
                  <span>
                    Hiển thị {firstVisibleOrder}–{lastVisibleOrder} /{" "}
                    {filteredOrderCount} đơn
                  </span>
                  <div>
                    <button
                      type="button"
                      className="button button-dark"
                      disabled={orderPage <= 1 || refreshing}
                      onClick={() => setOrderPage((page) => Math.max(1, page - 1))}
                    >
                      Trang trước
                    </button>
                    <strong>
                      {orderPage} / {totalOrderPages}
                    </strong>
                    <button
                      type="button"
                      className="button button-dark"
                      disabled={orderPage >= totalOrderPages || refreshing}
                      onClick={() =>
                        setOrderPage((page) => Math.min(totalOrderPages, page + 1))
                      }
                    >
                      Trang sau
                    </button>
                  </div>
                </nav>
              )}
            </section>
          </>
        )}

        {/* ========================================================================= */}
        {/* TAB 2: PRODUCT RECIPES MANAGEMENT */}
        {/* ========================================================================= */}
        {activeTab === "recipes" && (
          <section className="admin-recipes-section">
            <div className="recipes-section-header">
              <div>
                <h2>Danh Sách Công Thức Ginger Shot Chuẩn</h2>
                <p>
                  Quản lý và chỉnh sửa thành phần, độ cay, màu sắc và giá bán cơ bản của các công thức chuẩn.
                </p>
              </div>
              <button
                type="button"
                className="button button-orange"
                onClick={openCreateRecipeModal}
              >
                <Plus size={18} /> Thêm công thức mới
              </button>
            </div>

            {loadingProducts ? (
              <div className="admin-table-empty">
                <RefreshCw size={36} className="spin-animate" />
                <p>Đang tải danh sách công thức...</p>
              </div>
            ) : (
              <div className="admin-recipes-grid">
                {products.map((product) => (
                  <article key={product.id} className="admin-recipe-card">
                    <div
                      className="recipe-card-color-strip"
                      style={{ background: product.liquidColor || "#F59E0B" }}
                    />
                    <div className="recipe-card-image">
                      <Image
                        src={displayProductImage(product.imageUrl)}
                        alt={`Ảnh chai ${product.name}`}
                        fill
                        sizes="(max-width: 720px) 90vw, 320px"
                        unoptimized={product.imageUrl?.startsWith("/api/uploads/")}
                      />
                    </div>
                    <div className="recipe-card-content">
                      <div className="recipe-card-top">
                        <div>
                          <span className="recipe-slug-tag">
                            /{product.slug}
                          </span>
                          <h3>{product.name}</h3>
                        </div>
                        <div className="recipe-price-tag">
                          {formatVnd(product.basePrice)}
                        </div>
                      </div>

                      <p className="recipe-desc">{product.description}</p>

                      <div className="recipe-meta-row">
                        <div className="recipe-spice-badge">
                          <Flame size={14} />
                          <span>Độ cay: {product.spiceLevel}/5</span>
                        </div>
                        <span
                          className={`recipe-status-pill ${product.isActive ? "active" : "inactive"}`}
                        >
                          {product.isActive ? "Đang mở bán" : "Tạm ẩn"}
                        </span>
                      </div>

                      <div className="recipe-ingredients-wrap">
                        <strong>Thành phần công thức:</strong>
                        <div className="ingredient-chips">
                          {product.ingredients?.map((ing, i) => (
                            <span key={i} className="ingredient-chip">
                              {ing}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="recipe-card-actions">
                        <button
                          type="button"
                          className="button button-dark recipe-btn-edit"
                          onClick={() => openEditRecipeModal(product)}
                        >
                          <Edit3 size={15} /> Chỉnh sửa công thức
                        </button>
                        <button
                          type="button"
                          className="action-icon-btn delete-btn"
                          onClick={() => void handleDeleteRecipe(product.id)}
                          title="Xoá công thức"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}
      </main>

      {/* ========================================================================= */}
      {/* MODAL 1: EDIT ORDER DETAILS */}
      {/* ========================================================================= */}
      {editingOrder && (
        <div
          className="admin-modal-backdrop"
          onClick={() => setEditingOrder(null)}
        >
          <div
            className="admin-modal-card edit-order-modal"
            onClick={(e) => e.stopPropagation()}
            ref={adminModalRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-order-modal-title"
            tabIndex={-1}
          >
            <div className="modal-header">
              <div>
                <span className="modal-eyebrow">CHỈNH SỬA ĐƠN HÀNG</span>
                <h2 id="edit-order-modal-title">Mã đơn: {editingOrder.orderCode}</h2>
              </div>
              <button
                type="button"
                className="modal-close-btn"
                ref={adminModalCloseRef}
                onClick={() => setEditingOrder(null)}
                aria-label="Đóng cửa sổ chỉnh sửa đơn hàng"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveOrderEdits} className="modal-body">
              <div className="admin-form-section-title">
                <User size={16} /> Thông Tin Khách Hàng
              </div>
              <div className="admin-form-grid">
                <div className="admin-form-field">
                  <label>Họ và tên khách hàng</label>
                  <input
                    type="text"
                    value={editCustomerName}
                    onChange={(e) => setEditCustomerName(e.target.value)}
                    required
                  />
                </div>
                <div className="admin-form-field">
                  <label>Số điện thoại</label>
                  <input
                    type="tel"
                    value={editPhone}
                    onChange={(e) => setEditPhone(e.target.value)}
                    required
                  />
                </div>
                <div className="admin-form-field">
                  <label>Email liên hệ</label>
                  <input
                    type="email"
                    value={editEmail}
                    onChange={(e) => setEditEmail(e.target.value)}
                  />
                </div>
                <div className="admin-form-field">
                  <label>Ngày giao dự kiến</label>
                  <input
                    type="date"
                    value={editDeliveryDate}
                    onChange={(e) => setEditDeliveryDate(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="admin-form-section-title">
                <MapPin size={16} /> Địa Chỉ Giao Hàng
              </div>
              <div className="admin-form-grid">
                <div className="admin-form-field full-width">
                  <label>Địa chỉ cụ thể (Số nhà, tên đường)</label>
                  <input
                    type="text"
                    value={editLine1}
                    onChange={(e) => setEditLine1(e.target.value)}
                    required
                  />
                </div>
                <div className="admin-form-field">
                  <label>Phường / Xã</label>
                  <input
                    type="text"
                    value={editWard}
                    onChange={(e) => setEditWard(e.target.value)}
                  />
                </div>
                <div className="admin-form-field">
                  <label>Quận / Huyện</label>
                  <input
                    type="text"
                    value={editDistrict}
                    onChange={(e) => setEditDistrict(e.target.value)}
                  />
                </div>
                <div className="admin-form-field">
                  <label>Tỉnh / Thành phố</label>
                  <input
                    type="text"
                    value={editProvince}
                    onChange={(e) => setEditProvince(e.target.value)}
                  />
                </div>
                <div className="admin-form-field full-width">
                  <label>Ghi chú của khách hàng</label>
                  <textarea
                    rows={2}
                    value={editNote}
                    onChange={(e) => setEditNote(e.target.value)}
                    placeholder="Ghi chú giao hàng..."
                  />
                </div>
              </div>

              <div className="admin-form-section-title">
                <Layers size={16} /> Trạng Thái Đơn Hàng & Thanh Toán
              </div>
              <div className="admin-form-grid">
                <div className="admin-form-field">
                  <label>Trạng thái tiến trình đơn</label>
                  <select
                    value={editStatus}
                    onChange={(e) =>
                      setEditStatus(e.target.value as OrderStatus)
                    }
                  >
                    {editingOrder &&
                      orderStatusOptions
                        .filter(
                          ({ value }) =>
                            value === editingOrder.status ||
                            allowedStatusTransitions[
                              editingOrder.status
                            ].includes(value),
                        )
                        .map(({ value, label }) => (
                          <option key={value} value={value}>
                            {label}
                          </option>
                        ))}
                  </select>
                </div>

                <div className="admin-form-field">
                  <label>Trạng thái thanh toán</label>
                  <select
                    value={editPaymentStatus}
                    onChange={(e) =>
                      setEditPaymentStatus(e.target.value as PaymentStatus)
                    }
                  >
                    {editingOrder &&
                      paymentStatusOptions
                        .filter(
                          ({ value }) =>
                            value === editingOrder.paymentStatus ||
                            allowedPaymentTransitions[
                              editingOrder.paymentStatus
                            ].includes(value),
                        )
                        .map(({ value, label }) => (
                          <option key={value} value={value}>
                            {label}
                          </option>
                        ))}
                  </select>
                </div>
              </div>

              <div className="modal-actions-footer">
                <button
                  type="button"
                  className="button button-dark"
                  onClick={() => setEditingOrder(null)}
                >
                  Huỷ bỏ
                </button>
                <button
                  type="submit"
                  className="button button-orange"
                  disabled={savingOrder}
                >
                  <Save size={16} />
                  {savingOrder ? "Đang lưu..." : "Lưu thay đổi đơn hàng"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 2: CREATE / EDIT PRODUCT RECIPE */}
      {/* ========================================================================= */}
      {recipeModalOpen && (
        <div
          className="admin-modal-backdrop"
          onClick={closeRecipeModal}
        >
          <div
            className="admin-modal-card recipe-edit-modal"
            onClick={(e) => e.stopPropagation()}
            ref={adminModalRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="recipe-modal-title"
            tabIndex={-1}
          >
            <div className="modal-header">
              <div>
                <span className="modal-eyebrow">CÔNG THỨC SẢN PHẨM</span>
                <h2 id="recipe-modal-title">
                  {editingProduct
                    ? `Sửa công thức: ${editingProduct.name}`
                    : "Thêm công thức mới"}
                </h2>
              </div>
              <button
                type="button"
                className="modal-close-btn"
                ref={adminModalCloseRef}
                onClick={closeRecipeModal}
                aria-label="Đóng cửa sổ công thức"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveRecipe} className="modal-body">
              {productError && (
                <div className="auth-alert error">
                  <AlertTriangle size={16} />
                  <span>{productError}</span>
                </div>
              )}

              <div className="admin-form-grid">
                <div className="admin-form-field">
                  <label>Tên công thức / Tên sản phẩm *</label>
                  <input
                    type="text"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder="VD: Original Fire, Chanh Gừng Bạc Hà..."
                    required
                  />
                </div>

                <div className="admin-form-field">
                  <label>Slug đường dẫn (URL)</label>
                  <input
                    type="text"
                    value={formSlug}
                    onChange={(e) => setFormSlug(e.target.value)}
                    placeholder="original-fire"
                  />
                </div>

                <div className="admin-form-field full-width">
                  <label>Ảnh chai hiển thị trong Bestsellers</label>
                  <div className="product-image-upload">
                    <div className="product-image-preview">
                      <Image
                        src={formImagePreview}
                        alt="Xem trước ảnh chai sản phẩm"
                        fill
                        sizes="160px"
                        unoptimized={
                          formImagePreview.startsWith("blob:") ||
                          formImagePreview.startsWith("/api/uploads/")
                        }
                      />
                    </div>
                    <div className="product-image-upload-controls">
                      <label className="product-image-upload-button" htmlFor="product-bottle-image">
                        <Upload size={16} />
                        <span>{formImageFile ? "Chọn ảnh khác" : "Tải ảnh chai lên"}</span>
                      </label>
                      <input
                        ref={productImageInputRef}
                        id="product-bottle-image"
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/avif"
                        onChange={handleProductImageChange}
                      />
                      <button
                        type="button"
                        className="product-image-reset-button"
                        onClick={() => resetProductImage()}
                      >
                        <ImagePlus size={15} /> Dùng ảnh chai mặc định
                      </button>
                      <small>PNG, JPG, WEBP hoặc AVIF · tối đa 5 MB · nên dùng nền trong suốt.</small>
                    </div>
                  </div>
                </div>

                <div className="admin-form-field full-width">
                  <label>Mô tả hương vị & Công dụng *</label>
                  <textarea
                    rows={2}
                    value={formDescription}
                    onChange={(e) => setFormDescription(e.target.value)}
                    placeholder="Mô tả trải nghiệm vị giác..."
                    required
                  />
                </div>

                <div className="admin-form-field">
                  <label>Giá bán cơ bản (VNĐ) *</label>
                  <input
                    type="number"
                    min={1000}
                    step={1000}
                    value={formBasePrice}
                    onChange={(e) => setFormBasePrice(Number(e.target.value))}
                    required
                  />
                </div>

                <div className="admin-form-field">
                  <label>Độ cay tiêu chuẩn (1 - 5)</label>
                  <div className="spice-select-buttons">
                    {[1, 2, 3, 4, 5].map((lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        className={`spice-btn ${formSpiceLevel === lvl ? "active" : ""}`}
                        onClick={() => setFormSpiceLevel(lvl)}
                      >
                        {lvl} ★
                      </button>
                    ))}
                  </div>
                </div>

                <div className="admin-form-field">
                  <label>Màu sắc nước ép (Mã Hex)</label>
                  <div className="color-picker-wrap">
                    <input
                      type="color"
                      value={formLiquidColor}
                      onChange={(e) => setFormLiquidColor(e.target.value)}
                    />
                    <input
                      type="text"
                      value={formLiquidColor}
                      onChange={(e) => setFormLiquidColor(e.target.value)}
                    />
                  </div>
                </div>

                <div className="admin-form-field switch-field">
                  <label>Trạng thái kinh doanh</label>
                  <div className="checkbox-row">
                    <label>
                      <input
                        type="checkbox"
                        checked={formIsActive}
                        onChange={(e) => setFormIsActive(e.target.checked)}
                      />
                      <span>Mở bán cho khách hàng</span>
                    </label>
                    <label>
                      <input
                        type="checkbox"
                        checked={formFeatured}
                        onChange={(e) => setFormFeatured(e.target.checked)}
                      />
                      <span>Hiển thị nổi bật trang chủ</span>
                    </label>
                  </div>
                </div>
              </div>

              <div className="admin-form-field full-width mt-3">
                <label>Nguyên liệu thành phần công thức (Chọn để thêm):</label>
                <div className="ingredients-selection-grid">
                  {allIngredientsList.map((ing) => {
                    const isSelected = formIngredients.includes(ing);
                    return (
                      <button
                        key={ing}
                        type="button"
                        className={`ingredient-select-btn ${isSelected ? "selected" : ""}`}
                        onClick={() => toggleIngredientInForm(ing)}
                      >
                        {isSelected ? <Check size={14} /> : <Plus size={14} />}
                        <span>{ing}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="modal-actions-footer">
                <button
                  type="button"
                  className="button button-dark"
                  onClick={closeRecipeModal}
                >
                  Huỷ bỏ
                </button>
                <button
                  type="submit"
                  className="button button-orange"
                  disabled={savingProduct}
                >
                  <Save size={16} />
                  {savingProduct ? "Đang lưu..." : "Lưu công thức"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 3: VIEW ORDER DETAILS */}
      {/* ========================================================================= */}
      {selectedOrder && (
        <div
          className="admin-modal-backdrop"
          onClick={() => setSelectedOrder(null)}
        >
          <div
            className="admin-modal-card"
            onClick={(e) => e.stopPropagation()}
            ref={adminModalRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-order-detail-modal-title"
            tabIndex={-1}
          >
            <div className="modal-header">
              <div>
                <span className="modal-eyebrow">CHI TIẾT ĐƠN HÀNG</span>
                <h2 id="admin-order-detail-modal-title">{selectedOrder.orderCode}</h2>
              </div>
              <button
                type="button"
                className="modal-close-btn"
                ref={adminModalCloseRef}
                onClick={() => setSelectedOrder(null)}
                aria-label="Đóng chi tiết đơn hàng"
              >
                ✕
              </button>
            </div>

            <div className="modal-body">
              {/* Customer & Address */}
              <div className="modal-section-grid">
                <div className="modal-info-block">
                  <h3>
                    <User size={18} /> Khách Hàng
                  </h3>
                  <p>
                    <strong>Tên:</strong> {selectedOrder.customerName}
                  </p>
                  <p>
                    <strong>Số điện thoại:</strong>{" "}
                    <a
                      href={`tel:${selectedOrder.phone}`}
                      className="contact-link"
                    >
                      {selectedOrder.phone}
                    </a>
                  </p>
                  <p>
                    <strong>Email:</strong>{" "}
                    <a
                      href={`mailto:${selectedOrder.email}`}
                      className="contact-link"
                    >
                      {selectedOrder.email}
                    </a>
                  </p>
                </div>

                <div className="modal-info-block">
                  <h3>
                    <MapPin size={18} /> Địa Chỉ Giao Hàng
                  </h3>
                  <p>
                    <strong>Địa chỉ:</strong>{" "}
                    {selectedOrder.shippingAddressSnapshot.line1}
                  </p>
                  <p>
                    <strong>Khu vực:</strong>{" "}
                    {selectedOrder.shippingAddressSnapshot.ward},{" "}
                    {selectedOrder.shippingAddressSnapshot.district},{" "}
                    {selectedOrder.shippingAddressSnapshot.province}
                  </p>
                  <p>
                    <strong>Ngày giao mong muốn:</strong>{" "}
                    {selectedOrder.deliveryDate}
                  </p>
                  {selectedOrder.shippingAddressSnapshot.note && (
                    <p className="highlight-note">
                      <strong>Ghi chú:</strong>{" "}
                      {selectedOrder.shippingAddressSnapshot.note}
                    </p>
                  )}
                  {selectedOrder.cancelReason && (
                    <p className="cancel-reason-callout">
                      <AlertTriangle size={15} />
                      <strong>Lý do huỷ đơn:</strong> {selectedOrder.cancelReason}
                    </p>
                  )}
                </div>
              </div>

              {/* Items breakdown */}
              <div className="modal-items-section">
                <h3>
                  <Package size={18} /> Danh Sách Sản Phẩm & Công Thức
                </h3>
                <div className="modal-items-list">
                  {selectedOrder.items.map((item, index) => (
                    <div key={index} className="modal-item-row">
                      <div className="modal-item-main">
                        <span
                          className="modal-item-dot"
                          style={{
                            background: item.liquidColor || "#EE9B00",
                          }}
                        />
                        <div>
                          <h4>{item.recipeName || item.productName}</h4>
                          <span className="base-name-tag">
                            Nền: {item.productName}
                          </span>
                          <div className="item-taste-levels">
                            <span>Cay: {item.spiceLevel}/5</span>
                            <span>Chua: {item.sourLevel}/5</span>
                            <span>Ngọt: {item.sweetLevel}/5</span>
                            <span>Đậm: {item.intensityLevel}/5</span>
                          </div>
                          {item.ingredientNames?.length ? (
                            <p className="item-addons-text">
                              <strong>Thêm vị:</strong>{" "}
                              {item.ingredientNames.join(", ")}
                            </p>
                          ) : null}
                        </div>
                      </div>
                      <div className="modal-item-pricing">
                        <span>
                          {item.bottleCount} chai × {item.quantity} gói
                        </span>
                        <strong>{formatVnd(item.unitPrice * item.quantity)}</strong>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Order Totals Breakdown */}
              <div className="modal-totals-box">
                <div className="totals-row">
                  <span>Tạm tính:</span>
                  <b>{formatVnd(selectedOrder.totals.subtotal)}</b>
                </div>
                {selectedOrder.totals.discount > 0 && (
                  <div className="totals-row discount-row">
                    <span>Giảm giá khuyến mãi:</span>
                    <b>-{formatVnd(selectedOrder.totals.discount)}</b>
                  </div>
                )}
                <div className="totals-row">
                  <span>Phí vận chuyển:</span>
                  <b>
                    {selectedOrder.totals.shippingFee === 0
                      ? "Miễn phí"
                      : formatVnd(selectedOrder.totals.shippingFee)}
                  </b>
                </div>
                <div className="totals-row final-total-row">
                  <span>TỔNG THANH TOÁN:</span>
                  <strong>{formatVnd(selectedOrder.totals.total)}</strong>
                </div>
              </div>

              {/* Status Update Quick Bar */}
              <div className="modal-status-bar">
                <span>Cập nhật trạng thái đơn:</span>
                <div className="status-button-group">
                  {(
                    [
                      "PENDING",
                      "CONFIRMED",
                      "PREPARING",
                      "SHIPPING",
                      "COMPLETED",
                      "CANCELLED",
                    ] as OrderStatus[]
                  ).map((st) => (
                    <button
                      key={st}
                      type="button"
                      className={`btn-set-status ${selectedOrder.status === st ? "active" : ""}`}
                      disabled={
                        st === selectedOrder.status ||
                        !allowedStatusTransitions[
                          selectedOrder.status
                        ].includes(st)
                      }
                      onClick={() =>
                        void updateStatus(selectedOrder.orderCode, st)
                      }
                    >
                      {statusConfig[st].label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <LogoutConfirmModal
        isOpen={logoutConfirmOpen}
        onClose={() => setLogoutConfirmOpen(false)}
        onConfirm={async () => {
          setLogoutConfirmOpen(false);
          await handleLogout();
        }}
      />
    </div>
  );
}
